import { getWedding } from "@/lib/wedding";

/*
  Song search for the request queue. Uses Apple's public iTunes search (no key
  needed; it has artwork and 30-second previews). Each result also gets a
  Spotify search link so the DJ can open it there.
*/

type Hit = { trackName?: string; artistName?: string; artworkUrl100?: string; previewUrl?: string; trackViewUrl?: string };

export async function GET(req: Request, ctx: RouteContext<"/wedding/[slug]/song-search">) {
  const { slug } = await ctx.params;
  if (!getWedding(slug)) return Response.json([], { status: 404 });
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 80) ?? "";
  if (q.length < 2) return Response.json([]);
  const base = process.env.SONG_SEARCH_URL ?? "https://itunes.apple.com/search";
  try {
    const res = await fetch(`${base}?${new URLSearchParams({ term: q, entity: "song", limit: "8", country: "NG" })}`, {
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 3600 },
    });
    const data = (await res.json()) as { results?: Hit[] };
    const songs = (data.results ?? [])
      .filter((r) => r.trackName)
      .map((r) => ({
        title: r.trackName!,
        artist: r.artistName ?? "",
        artwork: r.artworkUrl100?.replace("100x100", "200x200") ?? null,
        preview: r.previewUrl ?? null,
        link: `https://open.spotify.com/search/${encodeURIComponent(`${r.trackName} ${r.artistName ?? ""}`.trim())}`,
      }));
    return Response.json(songs, { headers: { "Cache-Control": "public, max-age=3600" } });
  } catch {
    return Response.json([], { status: 502 });
  }
}
