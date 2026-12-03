"use client";

import { useEffect, useState } from "react";
import { FlipNumber } from "./motion";

function parts(target: number, now: number) {
  const ms = Math.max(0, target - now);
  return {
    done: ms === 0,
    days: Math.floor(ms / 86_400_000),
    hours: Math.floor((ms % 86_400_000) / 3_600_000),
    minutes: Math.floor((ms % 3_600_000) / 60_000),
    seconds: Math.floor((ms % 60_000) / 1000),
  };
}

/** Days, hours, minutes and seconds to the wedding; "Married" after it. */
export function Countdown({ target, doneText }: { target: string; doneText: string }) {
  const when = Date.parse(target);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const first = setTimeout(() => setNow(Date.now()), 0);
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  if (now === null) return <div className="h-[4.5rem]" aria-hidden="true" />;
  const p = parts(when, now);
  if (p.done) return <p className="wed-foil font-wed-display text-4xl font-semibold italic sm:text-5xl">{doneText}</p>;

  const units: [number, string][] = [
    [p.days, p.days === 1 ? "day" : "days"],
    [p.hours, p.hours === 1 ? "hour" : "hours"],
    [p.minutes, "min"],
    [p.seconds, "sec"],
  ];
  return (
    <div className="flex items-end gap-5 sm:gap-8" role="timer" aria-label={`${p.days} days, ${p.hours} hours and ${p.minutes} minutes to go`}>
      {units.map(([n, label]) => (
        <div key={label} className="flex flex-col items-center">
          <FlipNumber value={String(n).padStart(label.startsWith("day") ? 1 : 2, "0")} className="font-wed-display text-5xl font-semibold tabular-nums leading-none text-[var(--wed-cream)] sm:text-6xl" />
          <span className="mt-1.5 font-wed-caps text-[10px] tracking-[0.25em] text-[var(--wed-gold-light)]">{label.toUpperCase()}</span>
        </div>
      ))}
    </div>
  );
}
