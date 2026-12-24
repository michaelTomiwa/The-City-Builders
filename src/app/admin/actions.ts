"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import { sendAlert } from "@/lib/push";
import { recentDuplicate } from "@/lib/duplicates";
import { plainText } from "@/lib/post-text";
import { markdownToHtml } from "@/lib/post-content";
import { parseSermonReply, videoIdFrom } from "@/lib/sermon-post";

function slugify(title: string) {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

type Db = Awaited<ReturnType<typeof createClient>>;

/**
 * A web address (slug) nobody else is using. If "my-post" is taken by another
 * post, this gives "my-post-2", then "my-post-3", instead of failing the save.
 */
async function uniqueSlug(supabase: Db, table: "posts" | "sermons" | "events" | "pages", wanted: string, id: string | null) {
  const base = slugify(wanted) || table.slice(0, -1);
  const { data } = await supabase.from(table).select("id, slug").like("slug", `${base}%`);
  const taken = new Set((data ?? []).filter((r) => r.id !== id).map((r) => r.slug as string));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

function text(formData: FormData, key: string) {
  return ((formData.get(key) as string | null) ?? "").trim();
}

function optional(formData: FormData, key: string) {
  return text(formData, key) || null;
}

/** Every admin action runs as a signed-in admin or author; RLS enforces the same on the database. */
async function staff() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || profile.role === "member") {
    throw new Error("Your account isn't approved to make changes yet.");
  }
  return { supabase, user };
}

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

/** Converts a datetime-local value entered in Lagos time to an ISO timestamp. */
function lagosToIso(value: string | null) {
  if (!value) return null;
  return new Date(`${value}:00+01:00`).toISOString();
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

// Posts --------------------------------------------------------------------

export async function savePost(formData: FormData) {
  const { supabase, user } = await staff();

  const id = optional(formData, "id");
  const title = text(formData, "title");
  const status = text(formData, "status"); // draft | publish | schedule
  const scheduledFor = lagosToIso(optional(formData, "publish_at"));
  const existingPublishedAt = optional(formData, "existing_published_at");
  const tags = text(formData, "tags")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .filter((t, i, all) => all.findIndex((x) => x.toLowerCase() === t.toLowerCase()) === i);

  const content = String(formData.get("content") ?? "");
  if (status !== "draft" && !plainText(content) && !/<img\s/i.test(content)) throw new Error("Write something in the post before publishing it.");

  let publishedAt: string | null = null;
  if (status === "publish") publishedAt = existingPublishedAt ?? new Date().toISOString();
  if (status === "schedule") publishedAt = scheduledFor ?? new Date().toISOString();

  const payload = {
    title,
    slug: await uniqueSlug(supabase, "posts", text(formData, "slug") || title, id),
    excerpt: optional(formData, "excerpt"),
    content,
    cover_image_url: optional(formData, "cover_image_url"),
    published: status !== "draft",
    published_at: publishedAt,
    featured: formData.get("featured") === "on",
    tags,
    updated_at: new Date().toISOString(),
  };

  if (payload.featured) {
    // only one featured post at a time
    check((await supabase.from("posts").update({ featured: false }).eq("featured", true)).error);
  }

  if (id) {
    check((await supabase.from("posts").update(payload).eq("id", id)).error);
  } else if (!(await recentDuplicate(supabase, "posts", { title: payload.title }))) {
    check((await supabase.from("posts").insert({ ...payload, author_id: user.id })).error);
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/blog", "layout");
  revalidatePath("/");
  redirect(`/admin/posts?saved=${encodeURIComponent(title)}`);
}

export async function togglePublish(formData: FormData) {
  const { supabase } = await staff();
  const id = text(formData, "id");
  const publish = text(formData, "publish") === "true";
  check(
    (
      await supabase
        .from("posts")
        .update({ published: publish, published_at: publish ? new Date().toISOString() : null })
        .eq("id", id)
    ).error
  );
  revalidatePath("/admin", "layout");
  revalidatePath("/blog", "layout");
  revalidatePath("/");
}

export async function toggleFeatured(formData: FormData) {
  const { supabase } = await staff();
  const id = text(formData, "id");
  const feature = text(formData, "feature") === "true";
  if (feature) check((await supabase.from("posts").update({ featured: false }).eq("featured", true)).error);
  check((await supabase.from("posts").update({ featured: feature }).eq("id", id)).error);
  revalidatePath("/admin", "layout");
  revalidatePath("/blog", "layout");
}

export async function duplicatePost(formData: FormData) {
  const { supabase, user } = await staff();
  const id = text(formData, "id");
  const { data: post, error } = await supabase.from("posts").select("*").eq("id", id).single();
  check(error);
  const copy = {
    title: `${post.title} (copy)`,
    slug: `${post.slug}-copy-${Date.now().toString(36)}`,
    excerpt: post.excerpt,
    content: post.content,
    cover_image_url: post.cover_image_url,
    tags: post.tags ?? [],
    published: false,
    published_at: null,
    featured: false,
    author_id: user.id,
  };
  const { data: created, error: insertError } = await supabase.from("posts").insert(copy).select("id").single();
  check(insertError);
  revalidatePath("/admin", "layout");
  redirect(`/admin/posts/${created!.id}/edit`);
}

export async function deletePost(formData: FormData) {
  const { supabase } = await staff();
  check((await supabase.from("posts").delete().eq("id", text(formData, "id"))).error);
  revalidatePath("/admin", "layout");
  revalidatePath("/blog", "layout");
  revalidatePath("/");
}

// Comments -----------------------------------------------------------------

export async function moderateComment(formData: FormData) {
  const { supabase } = await staff();
  const id = text(formData, "id");
  const action = text(formData, "action");
  if (action === "delete") {
    check((await supabase.from("post_comments").delete().eq("id", id)).error);
  } else {
    check((await supabase.from("post_comments").update({ approved: action === "approve" }).eq("id", id)).error);
  }
  revalidatePath("/admin", "layout");
  revalidatePath("/blog", "layout");
}

export async function approveAllComments() {
  const { supabase } = await staff();
  check((await supabase.from("post_comments").update({ approved: true }).eq("approved", false)).error);
  revalidatePath("/admin", "layout");
  revalidatePath("/blog", "layout");
}

// Prayer requests -------------------------------------------------------------

export async function updatePrayer(formData: FormData) {
  const { supabase } = await staff();
  const id = text(formData, "id");
  const action = text(formData, "action");
  if (action === "delete") {
    check((await supabase.from("prayer_requests").delete().eq("id", id)).error);
  } else if (action === "hide" || action === "show") {
    check((await supabase.from("prayer_requests").update({ is_public: action === "show" }).eq("id", id)).error);
  } else if (action === "new" || action === "prayed" || action === "answered") {
    check((await supabase.from("prayer_requests").update({ status: action }).eq("id", id)).error);
  }
  revalidatePath("/admin", "layout");
  revalidatePath("/prayer");
}

// Sermons ---------------------------------------------------------------------

function youtubeId(input: string) {
  const value = input.trim();
  if (/^[\w-]{11}$/.test(value)) return value;
  const match = value.match(/(?:v=|youtu\.be\/|\/live\/|\/embed\/|\/shorts\/)([\w-]{11})/);
  return match ? match[1] : null;
}

export async function saveSermon(formData: FormData) {
  const { supabase } = await staff();
  const id = optional(formData, "id");
  const title = text(formData, "title");
  const link = text(formData, "youtube_url");
  const videoId = link ? youtubeId(link) : null;
  if (link && !videoId) throw new Error("That doesn't look like a YouTube link. Paste the full video URL.");

  const payload = {
    title,
    slug: await uniqueSlug(supabase, "sermons", text(formData, "slug") || title, id),
    speaker: text(formData, "speaker") || "Pastor Michael Tomiwa",
    series_id: optional(formData, "series_id"),
    youtube_url: videoId ? `https://www.youtube.com/watch?v=${videoId}` : null,
    youtube_video_id: videoId,
    thumbnail_url: optional(formData, "thumbnail_url") ?? (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null),
    description: optional(formData, "description"),
    streamed_at: lagosToIso(optional(formData, "streamed_at")) ?? new Date().toISOString(),
  };

  if (id) check((await supabase.from("sermons").update(payload).eq("id", id)).error);
  else if (!(await recentDuplicate(supabase, "sermons", { title: payload.title }))) check((await supabase.from("sermons").insert(payload)).error);

  revalidatePath("/admin", "layout");
  revalidatePath("/sermons", "layout");
  revalidatePath("/");
  redirect("/admin/sermons");
}

export async function deleteSermon(formData: FormData) {
  const { supabase } = await staff();
  check((await supabase.from("sermons").delete().eq("id", text(formData, "id"))).error);
  revalidatePath("/admin", "layout");
  revalidatePath("/sermons", "layout");
  revalidatePath("/");
}

// Events ----------------------------------------------------------------------

export async function saveEvent(formData: FormData) {
  const { supabase } = await staff();
  const id = optional(formData, "id");
  const title = text(formData, "title");
  const startsAt = lagosToIso(optional(formData, "starts_at"));
  if (!startsAt) throw new Error("Choose when the gathering starts.");

  const payload = {
    title,
    slug: await uniqueSlug(supabase, "events", text(formData, "slug") || `${title}-${startsAt.slice(0, 10)}`, id),
    description: optional(formData, "description"),
    location: optional(formData, "location"),
    starts_at: startsAt,
    ends_at: lagosToIso(optional(formData, "ends_at")),
    cover_image_url: optional(formData, "cover_image_url"),
  };

  if (id) check((await supabase.from("events").update(payload).eq("id", id)).error);
  else if (!(await recentDuplicate(supabase, "events", { title: payload.title }))) check((await supabase.from("events").insert(payload)).error);

  revalidatePath("/admin", "layout");
  revalidatePath("/events");
  revalidatePath("/");
  redirect("/admin/events");
}

export async function deleteEvent(formData: FormData) {
  const { supabase } = await staff();
  check((await supabase.from("events").delete().eq("id", text(formData, "id"))).error);
  revalidatePath("/admin", "layout");
  revalidatePath("/events");
  revalidatePath("/");
}

// Settings, giving links, subscribers ---------------------------------------------

export async function saveAnnouncement(formData: FormData) {
  const { supabase } = await staff();
  check(
    (
      await supabase
        .from("site_settings")
        .update({
          announcement: optional(formData, "announcement"),
          announcement_link: optional(formData, "announcement_link"),
          announcement_active: formData.get("announcement_active") === "on",
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1)
    ).error
  );
  revalidatePath("/", "layout");
  redirect("/admin/settings?saved=announcement");
}

export async function saveGivingLink(formData: FormData) {
  const { supabase } = await staff();
  const id = optional(formData, "id");
  const payload = {
    label: text(formData, "label"),
    url: text(formData, "url"),
    is_active: formData.get("is_active") === "on",
  };
  if (!/^https?:\/\//.test(payload.url)) throw new Error("Giving links must start with https://");
  if (id) check((await supabase.from("giving_links").update(payload).eq("id", id)).error);
  else check((await supabase.from("giving_links").insert(payload)).error);
  revalidatePath("/give");
  revalidatePath("/admin/settings");
}

export async function deleteGivingLink(formData: FormData) {
  const { supabase } = await staff();
  check((await supabase.from("giving_links").delete().eq("id", text(formData, "id"))).error);
  revalidatePath("/give");
  revalidatePath("/admin/settings");
}

export async function deleteSubscriber(formData: FormData) {
  const { supabase } = await staff();
  check((await supabase.from("subscribers").delete().eq("id", text(formData, "id"))).error);
  revalidatePath("/admin/subscribers");
}

// Custom pages --------------------------------------------------------------------

export async function savePage(formData: FormData) {
  const { supabase } = await staff();

  const id = optional(formData, "id");
  const title = text(formData, "title");
  const payload = {
    title,
    slug: await uniqueSlug(supabase, "pages", text(formData, "slug") || title, id),
    content: (formData.get("content") as string) ?? "",
    published: formData.get("published") === "on",
    nav_label: optional(formData, "nav_label"),
    nav_order: Number(formData.get("nav_order") as string) || 0,
    updated_at: new Date().toISOString(),
  };

  if (id) check((await supabase.from("pages").update(payload).eq("id", id)).error);
  else if (!(await recentDuplicate(supabase, "pages", { title: payload.title }))) check((await supabase.from("pages").insert(payload)).error);

  revalidatePath("/admin/pages");
  revalidatePath("/p/[slug]", "page");
  revalidatePath("/", "layout");
  redirect("/admin/pages");
}

export async function deletePage(formData: FormData) {
  const { supabase } = await staff();
  check((await supabase.from("pages").delete().eq("id", text(formData, "id"))).error);
  revalidatePath("/admin/pages");
  revalidatePath("/", "layout");
}

export async function sendLiveAlert(formData: FormData) {
  await staff();
  const title = text(formData, "title");
  const body = text(formData, "body");
  if (!title) redirect("/admin/alerts?error=" + encodeURIComponent("Give the alert a title."));

  let result: Awaited<ReturnType<typeof sendAlert>>;
  try {
    result = await sendAlert({ key: `manual-${Date.now()}`, title, body, url: optional(formData, "url") ?? "/live" });
  } catch (err) {
    redirect("/admin/alerts?error=" + encodeURIComponent((err as Error).message));
  }
  revalidatePath("/admin/alerts");
  redirect(`/admin/alerts?sent=${result?.sent ?? 0}`);
}

export async function saveBrand(formData: FormData) {
  const { supabase } = await staff();
  check(
    (
      await supabase
        .from("site_settings")
        .update({
          logo_url: optional(formData, "logo_url"),
          pastor_image_url: optional(formData, "pastor_image_url"),
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1)
    ).error
  );
  revalidatePath("/", "layout");
  redirect("/admin/settings?saved=brand");
}

/** The pastor's bio and the church's address: shown on the site and to Google. */
export async function saveAboutChurch(formData: FormData) {
  const { supabase } = await staff();
  check(
    (
      await supabase
        .from("site_settings")
        .update({
          pastor_bio: text(formData, "pastor_bio").slice(0, 5000) || null,
          church_address: text(formData, "church_address").slice(0, 300) || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1)
    ).error
  );
  revalidatePath("/", "layout");
  redirect("/admin/settings?saved=about");
}

/** "Sermon to post": turns Claude's reply into a draft post with the video at the top, then opens it in the editor. */
export async function createSermonDraft(formData: FormData) {
  const { supabase, user } = await staff();
  const draft = parseSermonReply(String(formData.get("reply") ?? ""));
  if (!draft.body) throw new Error("Paste Claude's whole reply first.");
  const videoId = videoIdFrom(text(formData, "video"));
  const title = draft.title || text(formData, "video_title") || "A word from Pastor Michael";

  const watch = videoId ? `https://www.youtube.com/watch?v=${videoId}` : null;
  const top = watch
    ? `<p><a href="${watch}" target="_blank" rel="noopener noreferrer"><img src="https://i.ytimg.com/vi/${videoId}/hqdefault.jpg" alt="Watch the full message on YouTube"></a></p><p><a href="${watch}" target="_blank" rel="noopener noreferrer">▶ Watch the full message on YouTube</a></p>`
    : "";
  const content = top + markdownToHtml(draft.body);

  if (await recentDuplicate(supabase, "posts", { title })) redirect("/admin/posts");
  const { data: post, error } = await supabase
    .from("posts")
    .insert({
      title,
      slug: await uniqueSlug(supabase, "posts", title, null),
      excerpt: draft.summary || null,
      content,
      cover_image_url: videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null,
      published: false,
      published_at: null,
      featured: false,
      tags: draft.tags,
      author_id: user.id,
      updated_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  check(error);
  revalidatePath("/admin", "layout");
  const params = new URLSearchParams({ from: "sermon" });
  if (draft.check.length) params.set("check", JSON.stringify(draft.check));
  redirect(`/admin/posts/${post!.id}/edit?${params}`);
}

export async function moderateWish(formData: FormData) {
  const { supabase } = await staff();
  const id = text(formData, "id");
  const action = text(formData, "action");
  if (action === "delete") check((await supabase.from("wedding_wishes").delete().eq("id", id)).error);
  else check((await supabase.from("wedding_wishes").update({ hidden: action === "hide" }).eq("id", id)).error);
  revalidatePath("/admin/weddings");
  revalidatePath("/wedding", "layout");
}

export async function moderateWeddingPhoto(formData: FormData) {
  const { supabase } = await staff();
  const id = text(formData, "id");
  const action = text(formData, "action");
  if (action === "delete") {
    const { data } = await supabase.from("wedding_photos").select("path").eq("id", id).maybeSingle();
    if (data?.path) await supabase.storage.from("wedding-pov").remove([data.path]);
    check((await supabase.from("wedding_photos").delete().eq("id", id)).error);
  } else check((await supabase.from("wedding_photos").update({ hidden: action === "hide" }).eq("id", id)).error);
  revalidatePath("/admin/weddings");
}

export async function moderateWeddingSong(formData: FormData) {
  const { supabase } = await staff();
  const id = text(formData, "id");
  const action = text(formData, "action");
  if (action === "delete") check((await supabase.from("wedding_songs").delete().eq("id", id)).error);
  else check((await supabase.from("wedding_songs").update({ hidden: action === "hide" }).eq("id", id)).error);
  revalidatePath("/admin/weddings");
}

export async function deleteWeddingToast(formData: FormData) {
  const { supabase } = await staff();
  const id = text(formData, "id");
  const { data } = await supabase.from("wedding_toasts").select("path").eq("id", id).maybeSingle();
  if (data?.path) await supabase.storage.from("wedding-toasts").remove([data.path]);
  check((await supabase.from("wedding_toasts").delete().eq("id", id)).error);
  revalidatePath("/admin/weddings");
}

/** A fresh host key for a wedding: the old couple/usher link stops working everywhere. */
export async function newWeddingHostKey(formData: FormData) {
  const { supabase } = await staff();
  const wedding = text(formData, "wedding");
  const { randomBytes } = await import("node:crypto");
  check((await supabase.from("wedding_hosts").update({ key: randomBytes(12).toString("hex") }).eq("wedding", wedding)).error);
  revalidatePath("/admin/weddings");
}

export async function setWeddingSeats(formData: FormData) {
  const { supabase } = await staff();
  const wedding = text(formData, "wedding");
  const seats = Math.floor(Number(text(formData, "seats")));
  if (!(seats >= 1 && seats <= 5000)) throw new Error("Seats must be between 1 and 5000.");
  check((await supabase.from("wedding_hosts").update({ seats }).eq("wedding", wedding)).error);
  revalidatePath("/admin/weddings");
}
