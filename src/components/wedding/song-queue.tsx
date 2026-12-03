"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { SavedPass } from "@/lib/wedding-guest";

type Result = { title: string; artist: string; artwork: string | null; preview: string | null; link: string };
type Song = Result & { id: string; added_by: string | null; votes: number; mine: boolean };

function Art({ src, title }: { src: string | null; title: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" loading="lazy" />
  ) : (
    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[var(--wed-wine)] font-wed-display text-xl italic text-[var(--wed-gold-light)]">{title[0]}</span>
  );
}

/** Guests search, add up to N songs, and upvote the ones they promise to dance to. Most votes first. */
export function SongQueue({ wedding, pass, perGuest }: { wedding: string; pass: SavedPass; perGuest: number }) {
  const [songs, setSongs] = useState<Song[]>([]);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase.rpc("wedding_song_queue", { p_wedding: wedding, p_code: pass.code });
    if (Array.isArray(data)) setSongs(data as Song[]);
  }, [wedding, pass.code]);

  useEffect(() => {
    const t = setTimeout(load, 0);
    const id = setInterval(load, 20_000);
    return () => {
      clearTimeout(t);
      clearInterval(id);
    };
  }, [load]);

  useEffect(() => {
    if (q.trim().length < 2) return;
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/wedding/${wedding}/song-search?q=${encodeURIComponent(q.trim())}`);
        setResults(res.ok ? ((await res.json()) as Result[]) : []);
      } catch {
        setResults([]);
      }
      setSearching(false);
    }, 350);
    return () => clearTimeout(t);
  }, [q, wedding]);

  function preview(url: string | null) {
    audio.current?.pause();
    if (!url || playing === url) return setPlaying(null);
    audio.current = new Audio(url);
    audio.current.volume = 0.7;
    void audio.current.play();
    audio.current.addEventListener("ended", () => setPlaying(null));
    setPlaying(url);
  }

  useEffect(() => () => audio.current?.pause(), []);

  async function add(r: Result) {
    setError("");
    const { error: e } = await supabase.rpc("wedding_add_song", { p_code: pass.code, p_title: r.title, p_artist: r.artist, p_artwork: r.artwork ?? "", p_preview: r.preview ?? "", p_link: r.link });
    if (e) return setError(e.message);
    setQ("");
    setResults([]);
    void load();
  }

  async function vote(s: Song) {
    setSongs((list) => list.map((x) => (x.id === s.id ? { ...x, mine: !x.mine, votes: x.votes + (x.mine ? -1 : 1) } : x)).sort((a, b) => b.votes - a.votes));
    const { error: e } = await supabase.rpc("wedding_vote", { p_code: pass.code, p_song: s.id });
    if (e) setError(e.message);
    void load();
  }

  const mineAdded = songs.filter((s) => s.added_by === pass.name.split(" ")[0]).length;
  const typed = q.trim();

  return (
    <div>
      <div className="relative">
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            if (e.target.value.trim().length < 2) setResults([]);
          }}
          placeholder="Search a song you'll dance to…"
          className="h-14 w-full rounded-full border border-[var(--wed-gold)] bg-[var(--wed-cream)] px-6 text-xl text-[var(--wed-ink)] placeholder:text-[var(--wed-ink)]/45 focus:border-[var(--wed-wine)] focus:outline-none focus:ring-0"
        />
        {searching && <span className="absolute right-5 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin rounded-full border-2 border-[var(--wed-wine)] border-t-transparent" />}
      </div>
      <p className="mt-2 px-2 font-wed-sans text-sm text-[var(--wed-ink)]/60">
        Hi {pass.name.split(" ")[0]}! Add up to {perGuest} songs, and vote for as many as you like.
      </p>

      <AnimatePresence>
        {typed.length >= 2 && (
          <motion.ul initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 divide-y divide-[var(--wed-wine)]/10 overflow-hidden rounded-3xl bg-[var(--wed-cream)] shadow-[0_20px_40px_-25px_rgba(52,6,15,.5)]">
            {results.map((r) => (
              <li key={`${r.title}-${r.artist}`} className="flex items-center gap-3 px-4 py-3">
                <button type="button" onClick={() => preview(r.preview)} disabled={!r.preview} className="relative" aria-label={`Preview ${r.title}`}>
                  <Art src={r.artwork} title={r.title} />
                  {r.preview && <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/35 text-white">{playing === r.preview ? "❚❚" : "▶"}</span>}
                </button>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-lg font-semibold leading-tight text-[var(--wed-wine)]">{r.title}</span>
                  <span className="block truncate font-wed-sans text-sm text-[var(--wed-ink)]/60">{r.artist}</span>
                </span>
                <button type="button" onClick={() => add(r)} className="h-10 rounded-full bg-[var(--wed-wine)] px-4 font-wed-sans text-sm font-medium text-[var(--wed-cream)]">
                  Add
                </button>
              </li>
            ))}
            {!searching && (
              <li className="flex items-center justify-between gap-3 px-4 py-3 font-wed-sans text-sm">
                <span className="text-[var(--wed-ink)]/70">{results.length ? "Not the one?" : "No matches."} Add &ldquo;{typed}&rdquo; as typed.</span>
                <button type="button" onClick={() => add({ title: typed, artist: "", artwork: null, preview: null, link: `https://open.spotify.com/search/${encodeURIComponent(typed)}` })} className="h-9 shrink-0 rounded-full border border-[var(--wed-wine)] px-4 text-[var(--wed-wine)]">
                  Add
                </button>
              </li>
            )}
          </motion.ul>
        )}
      </AnimatePresence>
      {error && <p className="mt-3 px-2 font-wed-sans text-sm text-[#a3223f]">{error}</p>}

      <ol className="mt-8 space-y-2.5">
        <AnimatePresence initial={false}>
          {songs.map((s, i) => (
            <motion.li
              key={s.id}
              layout
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 sm:gap-4 sm:px-4 ${i < 3 ? "bg-[var(--wed-cream)] shadow-[0_14px_30px_-20px_rgba(52,6,15,.6)]" : "bg-[var(--wed-cream)]/50"}`}
            >
              <span className={`w-7 text-center font-wed-display text-2xl font-semibold italic ${i < 3 ? "wed-foil" : "text-[var(--wed-ink)]/40"}`}>{i + 1}</span>
              <button type="button" onClick={() => preview(s.preview)} disabled={!s.preview} className="relative" aria-label={`Preview ${s.title}`}>
                <Art src={s.artwork} title={s.title} />
                {s.preview && playing === s.preview && <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/40 text-white">❚❚</span>}
              </button>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-lg font-semibold leading-tight text-[var(--wed-wine)]">{s.title}</span>
                <span className="block truncate font-wed-sans text-sm text-[var(--wed-ink)]/60">
                  {s.artist}
                  {s.added_by ? ` · added by ${s.added_by}` : ""}
                </span>
              </span>
              <motion.button
                type="button"
                whileTap={{ scale: 1.3 }}
                onClick={() => vote(s)}
                aria-pressed={s.mine}
                aria-label={s.mine ? `Take back your vote for ${s.title}` : `Vote for ${s.title}`}
                className={`flex h-12 min-w-[3.6rem] flex-col items-center justify-center rounded-xl border font-wed-sans transition ${s.mine ? "border-[var(--wed-wine)] bg-[var(--wed-wine)] text-[var(--wed-cream)]" : "border-[var(--wed-wine)]/25 text-[var(--wed-wine)] hover:border-[var(--wed-wine)]"}`}
              >
                <span className="text-sm leading-none">{s.mine ? "🔥" : "▲"}</span>
                <span className="text-sm font-medium tabular-nums">{s.votes}</span>
              </motion.button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
      {!songs.length && <p className="mt-6 font-wed-display text-2xl italic text-[var(--wed-ink)]/60">The dance floor is waiting. Add the first song.</p>}
      {mineAdded >= perGuest && <p className="mt-4 font-wed-sans text-sm text-[var(--wed-ink)]/60">You&apos;ve added your {perGuest}. Keep voting!</p>}
    </div>
  );
}
