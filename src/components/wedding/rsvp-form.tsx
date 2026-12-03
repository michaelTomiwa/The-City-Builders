"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { passCode } from "@/lib/qr";
import { savePass } from "@/lib/wedding-guest";
import { Confetti } from "./motion";
import { PassCard } from "./pass-card";

type Option = { id: string; name: string };

const field =
  "w-full rounded-none border-0 border-b border-[var(--wed-gold-light)]/40 bg-transparent px-0 py-2.5 text-xl text-[var(--wed-cream)] placeholder:text-[var(--wed-cream)]/40 focus:border-[var(--wed-gold)] focus:outline-none focus:ring-0";
const label = "font-wed-sans text-sm uppercase tracking-[0.18em] text-[var(--wed-gold-light)]/80";

type Done = { name: string; attending: boolean; code: string; guests: number; events: string[] };

export function RsvpForm({ wedding, events, couple, date, hashtag }: { wedding: string; events: Option[]; couple: string; date: string; hashtag: string }) {
  const [attending, setAttending] = useState<boolean | null>(null);
  const [chosen, setChosen] = useState<string[]>(events.map((e) => e.id));
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const [done, setDone] = useState<Done | null>(null);
  const [fire, setFire] = useState(0);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if ((form.get("website") as string)?.trim()) return; // bots fill the hidden field
    const name = String(form.get("name") ?? "").trim().slice(0, 120);
    if (!name || attending === null) return;
    setStatus("sending");
    const guests = attending ? Number(form.get("guests") ?? 1) : 0;
    const row = {
      wedding,
      name,
      phone: String(form.get("phone") ?? "").trim().slice(0, 40) || null,
      attending,
      guests,
      events: attending ? chosen : [],
      note: String(form.get("note") ?? "").trim().slice(0, 1000) || null,
    };
    // A fresh pass code; on the (very unlikely) clash with another guest's, roll again.
    let code = passCode();
    let { error } = await supabase.from("wedding_rsvps").insert({ ...row, code });
    if (error?.code === "23505") {
      code = passCode();
      ({ error } = await supabase.from("wedding_rsvps").insert({ ...row, code }));
    }
    if (error) return setStatus("error");
    if (attending) savePass(wedding, { code, name });
    setDone({ name, attending, code, guests, events: row.events });
    setStatus("idle");
    if (attending) setFire((n) => n + 1);
  }

  if (done) {
    const first = done.name.split(" ")[0];
    const url = `${window.location.origin}/wedding/${wedding}/pass/${done.code}`;
    return (
      <motion.div className="py-2" role="status" initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 120, damping: 14 }}>
        <Confetti fire={fire} />
        <p className="wed-foil font-wed-display text-5xl font-semibold italic leading-none sm:text-6xl">{done.attending ? `See you there, ${first}!` : `Thank you, ${first}.`}</p>
        {done.attending ? (
          <>
            <p className="mt-4 max-w-md text-xl leading-relaxed text-[var(--wed-cream)]/85">Here is your pass. Show the QR at the door; it lets in {done.guests === 1 ? "just you" : `your party of ${done.guests}`}.</p>
            <motion.div initial={{ rotateX: 70, y: 60, opacity: 0 }} animate={{ rotateX: 0, y: 0, opacity: 1 }} transition={{ delay: 0.4, duration: 1, ease: [0.22, 1, 0.36, 1] }} style={{ transformPerspective: 1000 }} className="mt-8 max-w-md">
              <PassCard
                notch="#4a0b19"
                p={{ name: done.name, guests: done.guests, events: events.filter((e) => done.events.includes(e.id)).map((e) => e.name), table: null, code: done.code, url, couple, date, hashtag }}
              />
            </motion.div>
            <div className="mt-6 flex flex-wrap gap-3 font-wed-sans">
              <a href={`/wedding/${wedding}/pass/${done.code}/card.png`} download={`pass-${done.code}.png`} className="inline-flex h-12 items-center rounded-full bg-[var(--wed-gold)] px-6 font-medium text-[var(--wed-deep)] transition hover:-translate-y-0.5 hover:bg-[var(--wed-gold-light)]">
                Save pass to photos
              </a>
              <a href={url} className="inline-flex h-12 items-center rounded-full border border-[var(--wed-gold-light)]/60 px-6 text-[var(--wed-cream)] transition hover:border-[var(--wed-gold)] hover:text-[var(--wed-gold-light)]">
                Open my pass
              </a>
            </div>
            <p className="mt-4 font-wed-sans text-sm text-[var(--wed-cream)]/60">Your pass also unlocks the song requests and video toasts below.</p>
          </>
        ) : (
          <p className="mt-3 max-w-md text-xl leading-relaxed text-[var(--wed-cream)]/85">We&apos;ll miss you, and we&apos;re grateful for your prayers.</p>
        )}
        <button type="button" onClick={() => setDone(null)} className="mt-6 font-wed-sans text-sm text-[var(--wed-cream)]/70 underline decoration-[var(--wed-gold)] underline-offset-4 hover:text-[var(--wed-cream)]">
          Reply for someone else
        </button>
      </motion.div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-8">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

      <fieldset>
        <legend className={`mb-3 ${label}`}>Will you be there?</legend>
        <div className="grid grid-cols-2 gap-3">
          {[
            [true, "Joyfully, yes"],
            [false, "Sadly, no"],
          ].map(([value, text]) => (
            <button
              key={String(value)}
              type="button"
              aria-pressed={attending === value}
              onClick={() => setAttending(value as boolean)}
              className={cn(
                "rounded-full border px-5 py-4 text-center font-wed-display text-2xl italic transition-all",
                attending === value
                  ? "border-[var(--wed-gold)] bg-gradient-to-b from-[var(--wed-gold-light)] to-[var(--wed-gold)] font-semibold text-[var(--wed-deep)] shadow-[0_10px_30px_-10px_rgba(243,220,160,.7)]"
                  : "border-[var(--wed-gold-light)]/40 text-[var(--wed-cream)] hover:border-[var(--wed-gold)]"
              )}
            >
              {text as string}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-8 sm:grid-cols-2">
        <label className="block">
          <span className={label}>Your name</span>
          <input name="name" required maxLength={120} autoComplete="name" className={field} placeholder="As on your invitation" />
        </label>
        <label className="block">
          <span className={label}>Phone or WhatsApp</span>
          <input name="phone" type="tel" maxLength={40} autoComplete="tel" className={field} placeholder="So the family can reach you" />
        </label>
      </div>

      {attending && (
        <>
          <label className="block max-w-[14rem]">
            <span className={label}>How many, with you?</span>
            <select name="guests" defaultValue="1" className={cn(field, "[&>option]:text-black")}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend className={`mb-3 ${label}`}>Which will you attend?</legend>
            <div className="flex flex-wrap gap-3">
              {events.map((e) => {
                const on = chosen.includes(e.id);
                return (
                  <button
                    key={e.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setChosen((c) => (on ? c.filter((x) => x !== e.id) : [...c, e.id]))}
                    className={cn(
                      "rounded-full border px-5 py-2 text-lg transition-colors",
                      on ? "border-[var(--wed-gold)] bg-[var(--wed-gold)]/15 text-[var(--wed-gold-light)]" : "border-[var(--wed-cream)]/30 text-[var(--wed-cream)]/60 line-through decoration-1 hover:border-[var(--wed-gold)]"
                    )}
                  >
                    {e.name}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </>
      )}

      <label className="block">
        <span className={label}>Anything we should know? (optional)</span>
        <textarea name="note" rows={2} maxLength={1000} className={cn(field, "resize-none")} placeholder="Dietary needs, a word for the couple" />
      </label>

      {status === "error" && <p className="text-[#ffc2b0]">Your reply didn&apos;t go through. Check your connection and send it again.</p>}

      <button
        type="submit"
        disabled={attending === null || status === "sending"}
        className="inline-flex h-14 items-center rounded-full border border-[var(--wed-gold)] bg-[var(--wed-cream)] px-10 font-wed-display text-2xl font-semibold italic text-[var(--wed-wine)] transition-all duration-300 hover:-translate-y-1 hover:bg-[var(--wed-gold-light)] hover:shadow-[0_12px_40px_rgba(243,220,160,.45)] disabled:cursor-not-allowed disabled:opacity-40"
      >
        {status === "sending" ? "Sending…" : attending === false ? "Send my reply" : "Get my pass"}
      </button>
    </form>
  );
}
