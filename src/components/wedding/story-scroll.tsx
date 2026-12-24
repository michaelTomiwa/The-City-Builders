"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "framer-motion";
import { useRef, useState } from "react";
import type { Chapter } from "@/lib/wedding";

/** Smooth curve through the pins, so the route looks like a journey and not a zigzag. */
function route(points: { x: number; y: number }[]) {
  if (!points.length) return "";
  let d = `M${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    const mx = (a.x + b.x) / 2,
      my = (a.y + b.y) / 2 - 12;
    d += ` Q${mx} ${my} ${b.x} ${b.y}`;
  }
  return d;
}

function VoiceNote({ note, mine }: { note: NonNullable<Chapter["voiceNote"]>; mine: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const bars = [6, 12, 18, 10, 22, 14, 8, 16, 20, 12, 7, 15, 19, 11, 6, 13, 17, 9];
  const ready = Boolean(note.src);
  return (
    <div className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${mine ? "bg-[#ffe9d6]" : "bg-white"}`}>
      {ready && <audio ref={audio} src={note.src} preload="none" onEnded={() => setPlaying(false)} />}
      <button
        type="button"
        disabled={!ready}
        onClick={() => {
          const a = audio.current;
          if (!a) return;
          if (playing) a.pause();
          else void a.play();
          setPlaying(!playing);
        }}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--wed-wine)] text-white disabled:opacity-40"
        aria-label={playing ? "Pause voice note" : "Play voice note"}
      >
        {playing ? "❚❚" : "▶"}
      </button>
      <div className="flex h-6 items-center gap-[3px]">
        {bars.map((h, i) => (
          <motion.span key={i} className="w-[3px] rounded-full bg-[var(--wed-wine)]/70" style={{ height: h }} animate={playing ? { scaleY: [1, 0.4, 1.2, 1] } : { scaleY: 1 }} transition={{ duration: 0.8, repeat: playing ? Infinity : 0, delay: i * 0.04 }} />
        ))}
      </div>
      <span className="font-wed-sans text-xs text-black/50">{ready ? `0:${String(note.seconds).padStart(2, "0")}` : "soon"}</span>
    </div>
  );
}

/** "How we met": a pin travels between cities as you scroll, and their chats pop up for each stop. */
export function StoryScroll({ chapters, groom, bride }: { chapters: Chapter[]; groom: string; bride: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 80, damping: 22 });
  const n = chapters.length;
  const [at, setAt] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setAt(Math.min(n - 1, Math.max(0, Math.floor(v * n * 0.999)))));

  // The pin rests on each city for most of its chapter, then travels to the next.
  const stops = chapters.flatMap((_, i) => [i / n, (i + 0.55) / n]);
  const xs = useTransform(progress, stops, chapters.flatMap((c) => [c.x, c.x]));
  const ys = useTransform(progress, stops, chapters.flatMap((c) => [c.y, c.y]));
  const left = useTransform(xs, (v) => `${v}%`);
  const top = useTransform(ys, (v) => `${v}%`);
  const draw = useTransform(progress, [0, (n - 1 + 0.55) / n], [0, 1]);
  const c = chapters[at];
  const unique = chapters.filter((x, i) => chapters.findIndex((y) => y.place === x.place) === i);

  return (
    <div ref={ref} className="relative" style={{ height: `${n * 110}svh` }}>
      <div className="sticky top-0 flex h-[100svh] flex-col gap-4 overflow-hidden px-4 py-6 sm:px-8 lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-center lg:gap-10 lg:py-10">
        {/* Map */}
        <div className="flex min-h-0 flex-[1.1] flex-col gap-3 lg:h-[80svh] lg:flex-none lg:gap-5">
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-[28px] border border-[var(--wed-gold)]/50 bg-[var(--wed-cream)] shadow-[0_30px_60px_-30px_rgba(0,0,0,.5)]">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <defs>
              <pattern id="story-grid" width="6" height="6" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r=".35" fill="#d6b36e" opacity=".5" />
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#story-grid)" />
            <path d="M-5 85 C 20 70, 30 95, 55 80 S 90 60, 105 70" stroke="#f6b896" strokeWidth="5" fill="none" opacity=".25" />
            <path d="M10 -5 C 25 30, 5 60, 30 105" stroke="#d6b36e" strokeWidth=".3" fill="none" strokeDasharray="1 1.5" opacity=".6" />
            <path d="M80 -5 C 60 40, 95 60, 70 105" stroke="#d6b36e" strokeWidth=".3" fill="none" strokeDasharray="1 1.5" opacity=".6" />
            <path d={route(chapters)} stroke="#5e1a47" strokeOpacity=".15" strokeWidth=".8" fill="none" strokeDasharray="1.5 1.5" vectorEffect="non-scaling-stroke" />
            <motion.path d={route(chapters)} stroke="#5e1a47" strokeWidth=".9" fill="none" strokeLinecap="round" style={{ pathLength: draw }} />
          </svg>
          {unique.map((x) => (
            <div key={x.place} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x.x}%`, top: `${x.y}%` }}>
              <span className="block h-3 w-3 rounded-full border-2 border-[var(--wed-gold)] bg-[var(--wed-cream)]" />
              <span className="absolute left-1/2 top-4 -translate-x-1/2 whitespace-nowrap font-wed-caps text-[10px] tracking-[0.25em] text-[var(--wed-wine)]/70 sm:text-xs">{x.place.toUpperCase()}</span>
            </div>
          ))}
          <motion.div className="absolute z-10 -translate-x-1/2 -translate-y-full" style={{ left, top }}>
            <motion.span className="absolute left-1/2 top-full h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--wed-wine)]/25" animate={{ scale: [0.6, 1.6], opacity: [0.8, 0] }} transition={{ duration: 1.6, repeat: Infinity }} />
            <svg viewBox="0 0 40 52" className="relative h-12 w-10 drop-shadow-[0_6px_8px_rgba(0,0,0,.4)]">
              <path d="M20 51 C 20 51, 2 30, 2 19 A 18 18 0 0 1 38 19 C 38 30, 20 51, 20 51 Z" fill="#5e1a47" />
              <path d="M20 28 C 12 22, 11 15, 15.5 13 C 18 12, 19.5 13.5, 20 15 C 20.5 13.5, 22 12, 24.5 13 C 29 15, 28 22, 20 28 Z" fill="#f1dda8" />
            </svg>
          </motion.div>
        </div>
          <AnimatePresence mode="wait">
            <motion.div key={at} className="px-1 sm:px-2" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.45 }}>
              <p className="font-wed-caps text-xs tracking-[0.3em] text-[var(--wed-gold)]">
                {String(at + 1).padStart(2, "0")} · {c.when.toUpperCase()}
              </p>
              <h3 className="mt-1 font-wed-display text-3xl font-semibold italic leading-none text-[var(--wed-gold-light)] sm:text-5xl">{c.title}</h3>
              <p className="mt-1 max-w-lg text-lg leading-snug text-[var(--wed-blush)]/85 max-sm:line-clamp-3 sm:text-xl">{c.text}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Phone with their messages */}
        <div className="relative mx-auto flex min-h-0 w-full max-w-sm flex-1 flex-col overflow-hidden rounded-[34px] border-[6px] border-[var(--wed-deep)] bg-[#f3eadb] shadow-[0_30px_60px_-20px_rgba(0,0,0,.6)] lg:h-[72svh] lg:flex-none">
          <div className="wed-satin flex items-center gap-3 px-4 py-3 text-[var(--wed-cream)]">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--wed-gold)] font-wed-display text-lg font-semibold italic text-[var(--wed-deep)]">{(c.chat[0]?.from === "her" ? groom : bride)[0]}</span>
            <div className="font-wed-sans leading-tight">
              <p className="text-[15px] font-medium">
                {bride} &amp; {groom}
              </p>
              <p className="text-xs text-[var(--wed-cream)]/70">{c.place}</p>
            </div>
          </div>
          <div className="flex min-h-0 flex-1 flex-col justify-end gap-2 overflow-hidden p-3 font-wed-sans text-[15px] leading-snug">
            <AnimatePresence mode="popLayout">
              {[...c.chat.map((m, i) => ({ ...m, key: `${at}-${i}`, i, voice: false })), ...(c.voiceNote ? [{ from: "her" as const, text: "", time: undefined, key: `${at}-vn`, i: c.chat.length, voice: true }] : [])].map((m) => {
                const mine = m.from === "him";
                return (
                  <motion.div
                    key={m.key}
                    layout
                    initial={{ opacity: 0, scale: 0.6, y: 20, x: mine ? 30 : -30 }}
                    animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
                    exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.15 } }}
                    transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.15 + m.i * 0.35 }}
                    className={`max-w-[82%] ${mine ? "self-end" : "self-start"}`}
                    style={{ transformOrigin: mine ? "bottom right" : "bottom left" }}
                  >
                    {m.voice && c.voiceNote ? (
                      <VoiceNote note={c.voiceNote} mine={mine} />
                    ) : (
                      <div className={`rounded-2xl px-3.5 py-2 shadow-sm ${mine ? "rounded-br-md bg-[#ffe9d6] text-black/85" : "rounded-bl-md bg-white text-black/85"}`}>
                        {m.text}
                        {m.time && <span className="ml-2 align-bottom text-[10px] text-black/40">{m.time}</span>}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Where you are in the story */}
        <div className="absolute right-3 top-1/2 hidden -translate-y-1/2 flex-col gap-2 lg:flex" aria-hidden="true">
          {chapters.map((_, i) => (
            <span key={i} className={`h-2 w-2 rounded-full transition-all ${i === at ? "h-6 bg-[var(--wed-gold)]" : "bg-[var(--wed-gold)]/30"}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
