"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

export type Stop = {
  id: string;
  short: string;
  name: string;
  weekday: string;
  day: string;
  month: string;
  time: string;
  venue: string;
  address: string;
  dress?: string;
  note?: string;
  start: number; // ms
  end: number;
  links: { google: string; apple: string; uber: string; bolt: string; address: string; calendar: string };
};

function until(ms: number) {
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  if (d > 0) return `in ${d} day${d === 1 ? "" : "s"}, ${h} hr`;
  if (h > 0) return `in ${h} hr ${m} min`;
  return `in ${m} min`;
}

function status(s: Stop, now: number) {
  if (now >= s.end) return { tone: "done", text: "Done. Thank you for coming!" };
  if (now >= s.start) return { tone: "now", text: "Happening now" };
  return { tone: "soon", text: `Starts ${until(s.start - now)}` };
}

const btn = "inline-flex h-12 items-center justify-center gap-2 rounded-full px-5 font-wed-sans text-[15px] font-medium transition hover:-translate-y-0.5";

/** One tab per celebration, a live status, and one-tap directions or a ride. */
export function Itinerary({ stops }: { stops: Stop[] }) {
  const [now, setNow] = useState<number | null>(null);
  const [active, setActive] = useState(stops[0]?.id);
  const [picked, setPicked] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  // Open on whatever is happening now or next, until the guest picks a tab.
  const auto = now === null ? stops[0] : (stops.find((s) => now < s.end) ?? stops[stops.length - 1]);
  const current = stops.find((s) => s.id === (picked ? active : auto?.id)) ?? stops[0];
  const st = now === null ? null : status(current, now);

  async function bolt() {
    try {
      await navigator.clipboard.writeText(current.links.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 4000);
    } catch {}
    window.location.href = current.links.bolt;
  }

  return (
    <div>
      <div role="tablist" aria-label="Celebrations" className="relative grid grid-cols-3 rounded-full border border-[var(--wed-gold)]/60 bg-[var(--wed-cream)]/60 p-1.5 backdrop-blur">
        {stops.map((s) => {
          const on = s.id === current.id;
          return (
            <button
              key={s.id}
              role="tab"
              aria-selected={on}
              onClick={() => {
                setActive(s.id);
                setPicked(true);
              }}
              className={`relative z-10 h-12 rounded-full font-wed-caps text-[11px] tracking-[0.18em] transition-colors sm:text-sm ${on ? "text-[var(--wed-cream)]" : "text-[var(--wed-wine)] hover:text-[var(--wed-gold)]"}`}
            >
              {on && <motion.span layoutId="tab" className="wed-satin absolute inset-0 -z-10 rounded-full shadow-[0_8px_24px_-8px_rgba(52,6,15,.6)]" transition={{ type: "spring", stiffness: 300, damping: 30 }} />}
              {s.short.toUpperCase()}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          role="tabpanel"
          initial={{ opacity: 0, y: 30, rotateX: -12 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformPerspective: 1000 }}
          className="wed-frame mt-6 overflow-hidden rounded-[28px] bg-[var(--wed-cream)] p-7 shadow-[0_30px_60px_-30px_rgba(52,6,15,.45)] sm:p-10"
        >
          <div className="grid gap-8 sm:grid-cols-[10rem_minmax(0,1fr)]">
            <div className="flex items-end gap-3 sm:block">
              <motion.p initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 160, damping: 12, delay: 0.1 }} className="wed-foil font-wed-display text-8xl font-semibold leading-[0.8] sm:text-9xl">
                {current.day}
              </motion.p>
              <p className="pb-1 font-wed-caps text-sm tracking-[0.2em] text-[var(--wed-wine)] sm:mt-3">
                {current.weekday.toUpperCase()}
                <br />
                {current.month.toUpperCase()}
              </p>
            </div>
            <div>
              {st && (
                <p className={`inline-flex items-center gap-2 rounded-full px-3 py-1 font-wed-sans text-sm ${st.tone === "now" ? "bg-[var(--wed-wine)] text-[var(--wed-cream)]" : "bg-[var(--wed-blush)] text-[var(--wed-wine)]"}`}>
                  {st.tone === "now" && <span className="h-2 w-2 animate-ping rounded-full bg-[var(--wed-gold-light)]" />}
                  {st.text}
                </p>
              )}
              <h3 className="mt-3 font-wed-display text-4xl font-semibold italic text-[var(--wed-wine)] sm:text-5xl">{current.name}</h3>
              <p className="mt-2 text-xl">{current.time}</p>
              <p className="text-xl">
                {current.venue}
                {current.address && current.address !== current.venue ? `, ${current.address}` : ""}
              </p>
              {current.dress && (
                <p className="mt-3 font-wed-sans text-sm uppercase tracking-[0.15em] text-[var(--wed-ink)]/70">
                  Dress: <span className="normal-case tracking-normal text-[var(--wed-ink)]">{current.dress}</span>
                </p>
              )}
              {current.note && <p className="mt-3 max-w-lg text-lg leading-relaxed text-[var(--wed-ink)]/80">{current.note}</p>}

              <div className="mt-6 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
                <a href={current.links.google} target="_blank" rel="noopener noreferrer" className={`${btn} wed-satin text-[var(--wed-cream)]`}>
                  <PinIcon /> Directions
                </a>
                <a href={current.links.uber} target="_blank" rel="noopener noreferrer" className={`${btn} bg-black text-white`}>
                  Uber there
                </a>
                <button type="button" onClick={bolt} className={`${btn} bg-[#34d186] text-[#063d24]`}>
                  Bolt there
                </button>
                <a href={current.links.apple} target="_blank" rel="noopener noreferrer" className={`${btn} border border-[var(--wed-wine)]/30 text-[var(--wed-wine)]`}>
                  Apple Maps
                </a>
                <a href={current.links.calendar} target="_blank" rel="noopener noreferrer" className={`${btn} col-span-2 border border-[var(--wed-gold)] text-[var(--wed-wine)]`}>
                  Add to calendar
                </a>
              </div>
              <AnimatePresence>
                {copied && (
                  <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 font-wed-sans text-sm text-[var(--wed-wine)]">
                    Address copied. Paste it into Bolt as your destination.
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" />
    </svg>
  );
}
