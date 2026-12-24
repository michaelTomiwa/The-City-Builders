import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase-server";
import { AdminHeader, Empty, Panel, Pill, smallButton } from "@/components/admin/ui";
import { getWedding, weddingSlugs } from "@/lib/wedding";
import { deleteWeddingToast, moderateWeddingPhoto, moderateWeddingSong, moderateWish, newWeddingHostKey, setWeddingSeats } from "../actions";
import { CopyText } from "@/components/wedding/copy-text";
import { absolute } from "@/lib/seo";
import { checkIn, setTable } from "@/app/wedding/[slug]/pass/[code]/actions";

export const metadata: Metadata = { title: "Weddings" };

type Rsvp = { id: string; wedding: string; name: string; phone: string | null; attending: boolean; guests: number; events: string[]; note: string | null; code: string | null; table_no: string | null; checked_in_at: string | null; created_at: string };
type Song = { id: string; wedding: string; title: string; artist: string; added_by: string | null; link: string | null; hidden: boolean; wedding_song_votes: { count: number }[] };
type Toast = { id: string; wedding: string; name: string; path: string; kind: "audio" | "video"; seconds: number | null; created_at: string };
type Photo = { id: string; wedding: string; name: string | null; path: string; hidden: boolean; created_at: string };
type Wish = { id: string; wedding: string; name: string; message: string; hidden: boolean; created_at: string };

const when = (iso: string) => new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

export default async function WeddingsAdmin() {
  const supabase = await createClient();
  const [{ data: r }, { data: wi }, { data: so }, { data: to }, { data: ph }, { data: ho }] = await Promise.all([
    supabase.from("wedding_rsvps").select("*").order("created_at", { ascending: false }),
    supabase.from("wedding_wishes").select("*").order("created_at", { ascending: false }),
    supabase.from("wedding_songs").select("id, wedding, title, artist, added_by, link, hidden, wedding_song_votes(count)"),
    supabase.from("wedding_toasts").select("*").order("created_at", { ascending: false }),
    supabase.from("wedding_photos").select("*").order("created_at", { ascending: false }).limit(300),
    supabase.from("wedding_hosts").select("wedding, key, seats"),
  ]);
  const hosts = (ho ?? []) as { wedding: string; key: string; seats: number }[];
  const rsvps = (r ?? []) as Rsvp[];
  const wishes = (wi ?? []) as Wish[];
  const songs = ((so ?? []) as Song[]).map((x) => ({ ...x, votes: x.wedding_song_votes?.[0]?.count ?? 0 })).sort((a, b) => b.votes - a.votes);
  const toasts = (to ?? []) as Toast[];
  const photos = (ph ?? []) as Photo[];
  const signed = toasts.length ? ((await supabase.storage.from("wedding-toasts").createSignedUrls(toasts.map((t) => t.path), 60 * 60 * 6)).data ?? []) : [];
  const toastUrl = new Map(signed.map((x) => [x.path, x.signedUrl]));
  const photoUrl = (path: string) => supabase.storage.from("wedding-pov").getPublicUrl(path).data.publicUrl;

  return (
    <>
      <AdminHeader title="Weddings" description="Wedding pages the church hosts for couples: who's coming, passes and tables, check-ins at the door, the DJ's song list, toasts, camera photos and wishes. To change a date, venue or story, ask for the wedding details file to be updated." />
      <div className="mt-8 space-y-12">
        {weddingSlugs().map((slug) => {
          const w = getWedding(slug)!;
          const mine = rsvps.filter((x) => x.wedding === slug);
          const yes = mine.filter((x) => x.attending);
          const guests = yes.reduce((n, x) => n + x.guests, 0);
          const wall = wishes.filter((x) => x.wedding === slug);
          const inDoor = yes.filter((x) => x.checked_in_at).reduce((n, x) => n + x.guests, 0);
          const queue = songs.filter((x) => x.wedding === slug);
          const myToasts = toasts.filter((x) => x.wedding === slug);
          const roll = photos.filter((x) => x.wedding === slug);
          const hostRow = hosts.find((x) => x.wedding === slug);
          const hostLink = hostRow ? absolute(`/wedding/${slug}/host?k=${hostRow.key}`) : null;
          return (
            <section key={slug}>
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="font-display text-3xl text-paper">
                  {w.bride} &amp; {w.groom}
                </h2>
                <Link href={`/wedding/${slug}`} target="_blank" className="text-sm text-gold-text hover:underline">
                  Open their page
                </Link>
              </div>

              {hostRow && hostLink && (
                <Panel className="mt-4">
                  <p className="font-medium text-paper">Couple &amp; ushers link</p>
                  <p className="mt-1 text-sm text-paper-dim">
                    Send this privately to the couple and their ushers. Opening it once on a phone unlocks the guest list ({guests} of {hostRow.seats} seats taken) and lets that phone check passes in at the door. Anyone with it can see guests&apos; phone numbers.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <code className="min-w-0 max-w-full break-all rounded bg-black/30 px-3 py-2 text-xs text-paper">{hostLink}</code>
                    <CopyText text={hostLink} label="Copy link" />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <form action={setWeddingSeats} className="flex items-center gap-2">
                      <input type="hidden" name="wedding" value={slug} />
                      <input name="seats" type="number" min={1} max={5000} defaultValue={hostRow.seats} className="h-9 w-24 rounded border border-white/20 bg-transparent px-2 text-paper" aria-label="Seat cap" />
                      <button className={smallButton}>Save seats</button>
                    </form>
                    <form action={newWeddingHostKey}>
                      <input type="hidden" name="wedding" value={slug} />
                      <button className={smallButton}>Make a new link (locks out the old one)</button>
                    </form>
                  </div>
                </Panel>
              )}

              <div className="mt-4 grid gap-4 sm:grid-cols-5">
                <Panel>
                  <p className="text-3xl text-paper">{guests}</p>
                  <p className="text-sm text-paper-dim">guests coming</p>
                </Panel>
                <Panel>
                  <p className="text-3xl text-paper">{yes.length}</p>
                  <p className="text-sm text-paper-dim">replied yes</p>
                </Panel>
                <Panel>
                  <p className="text-3xl text-paper">{inDoor}</p>
                  <p className="text-sm text-paper-dim">checked in at the door</p>
                </Panel>
                <Panel>
                  <p className="text-3xl text-paper">{mine.length - yes.length}</p>
                  <p className="text-sm text-paper-dim">can&apos;t come</p>
                </Panel>
                <Panel>
                  {w.events.map((e) => (
                    <p key={e.id} className="text-sm text-paper-dim">
                      <span className="text-paper">{yes.filter((x) => x.events.includes(e.id)).reduce((n, x) => n + x.guests, 0)}</span> at {e.name.toLowerCase()}
                    </p>
                  ))}
                </Panel>
              </div>

              <h3 className="mt-8 font-display text-2xl text-paper">Replies</h3>
              {mine.length ? (
                <div className="mt-3 overflow-x-auto rounded-md border border-steel bg-white">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-steel text-paper-dim">
                      <tr>
                        <th className="px-4 py-2 font-medium">Name</th>
                        <th className="px-4 py-2 font-medium">Reply</th>
                        <th className="px-4 py-2 font-medium">Attending</th>
                        <th className="px-4 py-2 font-medium">Pass</th>
                        <th className="px-4 py-2 font-medium">Table</th>
                        <th className="px-4 py-2 font-medium">Phone</th>
                        <th className="px-4 py-2 font-medium">Note</th>
                        <th className="px-4 py-2 font-medium">When</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-steel/70">
                      {mine.map((x) => (
                        <tr key={x.id} className="align-top">
                          <td className="px-4 py-3 text-paper">{x.name}</td>
                          <td className="px-4 py-3">{x.attending ? <Pill tone="green">Yes · {x.guests}</Pill> : <Pill tone="grey">No</Pill>}</td>
                          <td className="px-4 py-3 text-paper-dim">{x.attending ? w.events.filter((e) => x.events.includes(e.id)).map((e) => e.name).join(", ") || "—" : "—"}</td>
                          <td className="whitespace-nowrap px-4 py-3">
                            {x.attending && x.code ? (
                              <div className="flex flex-col items-start gap-1">
                                <Link href={`/wedding/${slug}/pass/${x.code}`} target="_blank" className="font-mono text-paper hover:text-gold-text">
                                  {x.code}
                                </Link>
                                <form action={checkIn}>
                                  <input type="hidden" name="code" value={x.code} />
                                  <input type="hidden" name="slug" value={slug} />
                                  {x.checked_in_at && <input type="hidden" name="undo" value="1" />}
                                  <button className={smallButton}>{x.checked_in_at ? `In at ${when(x.checked_in_at).split(", ").pop()} · undo` : "Check in"}</button>
                                </form>
                              </div>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {x.attending && x.code ? (
                              <form action={setTable} className="flex gap-1">
                                <input type="hidden" name="code" value={x.code} />
                                <input type="hidden" name="slug" value={slug} />
                                <input name="table" defaultValue={x.table_no ?? ""} maxLength={20} className="w-16 rounded border border-steel px-2 py-1 text-sm" aria-label={`Table for ${x.name}`} />
                                <button className={smallButton}>Save</button>
                              </form>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-4 py-3 text-paper-dim">{x.phone ? <a href={`https://wa.me/${x.phone.replace(/\D/g, "")}`} className="hover:text-gold-text">{x.phone}</a> : "—"}</td>
                          <td className="max-w-xs px-4 py-3 text-paper-dim">{x.note ?? ""}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-paper-dim">{when(x.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty>No replies yet. Share the page link with the guests.</Empty>
              )}

              <h3 className="mt-8 font-display text-2xl text-paper">Songs for the DJ</h3>
              {queue.length ? (
                <ol className="mt-3 divide-y divide-steel/70 rounded-md border border-steel bg-white">
                  {queue.map((x, i) => (
                    <li key={x.id} className={`flex flex-wrap items-center justify-between gap-3 p-3 ${x.hidden ? "opacity-50" : ""}`}>
                      <span className="text-sm">
                        <span className="mr-2 text-paper-dim">{i + 1}.</span>
                        <span className="text-paper">{x.title}</span>
                        {x.artist && <span className="text-paper-dim"> · {x.artist}</span>}
                        <span className="ml-2">
                          <Pill tone="green">{x.votes} {x.votes === 1 ? "vote" : "votes"}</Pill>
                        </span>
                        {x.added_by && <span className="ml-2 text-paper-dim">added by {x.added_by}</span>}
                      </span>
                      <form action={moderateWeddingSong} className="flex shrink-0 gap-2">
                        {x.link && (
                          <a href={x.link} target="_blank" rel="noopener noreferrer" className={smallButton}>
                            Spotify
                          </a>
                        )}
                        <input type="hidden" name="id" value={x.id} />
                        <button name="action" value={x.hidden ? "show" : "hide"} className={smallButton}>
                          {x.hidden ? "Show" : "Hide"}
                        </button>
                        <button name="action" value="delete" className={smallButton}>
                          Delete
                        </button>
                      </form>
                    </li>
                  ))}
                </ol>
              ) : (
                <Empty>No song requests yet.</Empty>
              )}

              <h3 className="mt-8 font-display text-2xl text-paper">Toasts for the couple</h3>
              {myToasts.length ? (
                <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {myToasts.map((x) => (
                    <li key={x.id} className="rounded-md border border-steel bg-white p-3">
                      {x.kind === "video" ? <video src={toastUrl.get(x.path) ?? undefined} controls playsInline className="aspect-[3/4] w-full rounded bg-black object-cover" /> : <audio src={toastUrl.get(x.path) ?? undefined} controls className="w-full" />}
                      <div className="mt-2 flex items-center justify-between gap-2 text-sm">
                        <span className="text-paper">
                          {x.name} <span className="text-paper-dim">· {when(x.created_at)}</span>
                        </span>
                        <span className="flex gap-2">
                          {toastUrl.get(x.path) && (
                            <a href={toastUrl.get(x.path)!} download className={smallButton}>
                              Download
                            </a>
                          )}
                          <form action={deleteWeddingToast}>
                            <input type="hidden" name="id" value={x.id} />
                            <button className={smallButton}>Delete</button>
                          </form>
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>No toasts yet.</Empty>
              )}

              <h3 className="mt-8 font-display text-2xl text-paper">POV camera roll ({roll.length})</h3>
              {roll.length ? (
                <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                  {roll.map((x) => (
                    <li key={x.id} className={`rounded-md border border-steel bg-white p-2 ${x.hidden ? "opacity-50" : ""}`}>
                      <a href={photoUrl(x.path)} target="_blank" rel="noopener noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={photoUrl(x.path)} alt={x.name ? `By ${x.name}` : "Guest photo"} loading="lazy" className="aspect-square w-full rounded object-cover" />
                      </a>
                      <p className="mt-1 truncate text-xs text-paper-dim">{x.name ?? "Guest"}</p>
                      <form action={moderateWeddingPhoto} className="mt-1 flex gap-1">
                        <input type="hidden" name="id" value={x.id} />
                        <button name="action" value={x.hidden ? "show" : "hide"} className={smallButton}>
                          {x.hidden ? "Show" : "Hide"}
                        </button>
                        <button name="action" value="delete" className={smallButton}>
                          Delete
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>No photos yet. The camera opens on the day.</Empty>
              )}

              <h3 className="mt-8 font-display text-2xl text-paper">Wishes</h3>
              {wall.length ? (
                <ul className="mt-3 divide-y divide-steel/70 rounded-md border border-steel bg-white">
                  {wall.map((x) => (
                    <li key={x.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className={x.hidden ? "opacity-50" : ""}>
                        <p className="text-paper">{x.message}</p>
                        <p className="mt-1 text-sm text-paper-dim">
                          {x.name} · {when(x.created_at)} {x.hidden && <Pill tone="grey">Hidden</Pill>}
                        </p>
                      </div>
                      <form action={moderateWish} className="flex shrink-0 gap-2">
                        <input type="hidden" name="id" value={x.id} />
                        <button name="action" value={x.hidden ? "show" : "hide"} className={smallButton}>
                          {x.hidden ? "Show" : "Hide"}
                        </button>
                        <button name="action" value="delete" className={smallButton}>
                          Delete
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>No wishes yet.</Empty>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
