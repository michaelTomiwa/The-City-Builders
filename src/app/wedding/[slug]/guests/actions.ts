"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { supabase } from "@/lib/supabase";
import { hostCookie, hostKey } from "@/lib/wedding-host";

async function keyFor(slug: string) {
  const key = await hostKey(slug);
  if (!key) throw new Error("Open the host link on this phone first.");
  return key;
}

function done(slug: string, code: string) {
  revalidatePath(`/wedding/${slug}/guests`);
  revalidatePath(`/wedding/${slug}/pass/${code}`);
  revalidatePath(`/wedding/${slug}`);
}

const read = (f: FormData) => ({ slug: String(f.get("slug") ?? ""), code: String(f.get("code") ?? "").toUpperCase() });

export async function hostCheckIn(f: FormData) {
  const { slug, code } = read(f);
  const { error } = await supabase.rpc("wedding_host_checkin", { p_wedding: slug, p_key: await keyFor(slug), p_code: code, p_undo: f.get("undo") === "1" });
  if (error) throw new Error("Couldn't check this pass in. Try again.");
  done(slug, code);
}

export async function hostSetTable(f: FormData) {
  const { slug, code } = read(f);
  const { error } = await supabase.rpc("wedding_host_table", { p_wedding: slug, p_key: await keyFor(slug), p_code: code, p_table: String(f.get("table") ?? "") });
  if (error) throw new Error("Couldn't save the table. Try again.");
  done(slug, code);
}

export async function hostCancel(f: FormData) {
  const { slug, code } = read(f);
  const { error } = await supabase.rpc("wedding_host_cancel", { p_wedding: slug, p_key: await keyFor(slug), p_code: code });
  if (error) throw new Error("Couldn't cancel this registration. Try again.");
  done(slug, code);
}

/** Locks the list on this phone again. */
export async function hostLeave(f: FormData) {
  const slug = String(f.get("slug") ?? "");
  (await cookies()).delete({ name: hostCookie(slug), path: `/wedding/${slug}` });
  revalidatePath(`/wedding/${slug}/guests`);
}
