"use client";

import { useEffect, useState } from "react";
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

type Seats = { seats: number; left: number } | null;

export function RsvpForm({ wedding, events, couple, date, hashtag, seats: initialSeats }: { wedding: string; events: Option[]; couple: string; date: string; hashtag: string; seats: Seats }) {
  const [seats, setSeats] = useState<Seats>(initialSeats);
  const [party, setParty] = useState(1);
  const [full, setFull] = useState<string | null>(null);
  // The page is cached for a minute; get the live count when it opens.
  useEffect(() => {
    const t = setTimeout(async () => {
      const { data } = await supabase.rpc("wedding_seats", { p_wedding: wedding });
      const row = (Array.isArray(data) ? data[0] : data) as { seats: number; seats_left: number } | undefined;
      if (row) setSeats({ seats: row.seats, left: row.seats_left });
    }, 0);
    return () => clearTimeout(t);
  }, [wedding]);
  const max = seats ? Math.min(75, seats.left) : 75;
  const closed = Boolean(seats && seats.left <= 0);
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
    if (attending && (closed || party < 1 || party > max)) return;
    const guests = attending ? party : 0;
    setFull(null);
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
    const left = /seats_full:(\d+)/.exec(error?.message ?? "")?.[1];
    if (left !== undefined) {
      const n = Number(left);
      setSeats((x) => (x ? { ...x, left: n } : x));
      setParty((p) => Math.max(1, Math.min(p, n)));
      setFull(n ? `Only ${n} seat${n === 1 ? " is" : "s are"} left now. Lower your party size and send it again.` : "Sorry, the last seats were just taken. Registration is now closed.");
      if (!n) setAttending(null);
      return setStatus("idle");
    }
    if (error) return setStatus("error");
    if (attending) setSeats((x) => (x ? { ...x, left: Math.max(0, x.left - guests) } : x));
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
        <p className="wed-foil inline-block pr-3 font-wed-script text-5xl leading-[1.2] sm:text-6xl">{done.attending ? `See you there, ${first}!` : `Thank you, ${first}.`}</p>
        {done.attending ? (
          <>
            <p className="mt-4 max-w-md text-xl leading-relaxed text-[var(--wed-cream)]/85">Here is your pass. Show the QR at the door; it lets in {done.guests === 1 ? "just you" : `your party of ${done.guests}`}.</p>
            <motion.div initial={{ rotateX: 70, y: 60, opacity: 0 }} animate={{ rotateX: 0, y: 0, opacity: 1 }} transition={{ delay: 0.4, duration: 1, ease: [0.22, 1, 0.36, 1] }} style={{ transformPerspective: 1000 }} className="mt-8 max-w-md">
              <PassCard
                notch="#3a0f30"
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

      {seats && (
        <div className="wed-sheen flex items-center gap-4 rounded-2xl border border-[var(--wed-gold)]/50 bg-[var(--wed-deep)]/40 px-5 py-4" aria-live="polite">
          <p className="wed-foil font-wed-display text-5xl font-semibold leading-none lining-nums tabular-nums">{seats.left}</p>
          <div className="font-wed-sans">
            <p className="text-[var(--wed-cream)]">{closed ? "All seats are taken" : `of ${seats.seats} seats left`}</p>
            <div className="mt-2 h-1.5 w-40 overflow-hidden rounded-full bg-white/15 sm:w-56">
              <motion.div className="h-full rounded-full bg-gradient-to-r from-[var(--wed-gold)] to-[var(--wed-gold-light)]" initial={false} animate={{ width: `${Math.round(((seats.seats - seats.left) / seats.seats) * 100)}%` }} transition={{ duration: 0.8 }} />
            </div>
          </div>
        </div>
      )}
      {closed && <p className="rounded-2xl border border-[var(--wed-gold)]/40 px-5 py-4 text-xl leading-relaxed text-[var(--wed-cream)]/85">All {seats?.seats} seats are taken, so registration is closed. You can still let the couple know you can&apos;t make it, and leave them a wish below.</p>}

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
              disabled={value === true && closed}
              aria-pressed={attending === value}
              onClick={() => setAttending(value as boolean)}
              className={cn(
                "rounded-full border px-5 py-4 text-center font-wed-display text-2xl italic transition-all disabled:cursor-not-allowed disabled:opacity-30",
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
          <div>
            <span className={label}>How many people are coming, with you?</span>
            <div className="mt-2 flex items-center gap-3">
              <button type="button" onClick={() => setParty((p) => Math.max(1, p - 1))} disabled={party <= 1} className="h-12 w-12 rounded-full border border-[var(--wed-gold)]/60 text-2xl text-[var(--wed-gold-light)] disabled:opacity-30" aria-label="One fewer">
                −
              </button>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={max}
                value={party}
                onChange={(e) => setParty(Math.max(1, Math.min(max, Math.floor(Number(e.target.value) || 1))))}
                className="h-12 w-24 rounded-full border border-[var(--wed-gold)]/60 bg-transparent text-center font-wed-display text-3xl font-semibold lining-nums text-[var(--wed-cream)] [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
                aria-label="Party size"
              />
              <button type="button" onClick={() => setParty((p) => Math.min(max, p + 1))} disabled={party >= max} className="h-12 w-12 rounded-full border border-[var(--wed-gold)]/60 text-2xl text-[var(--wed-gold-light)] disabled:opacity-30" aria-label="One more">
                +
              </button>
            </div>
            <p className="mt-2 font-wed-sans text-sm text-[var(--wed-cream)]/60">{seats ? `Up to ${max}, the seats left.` : "Count everyone in your party, you included."}</p>
          </div>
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

      {full && <p className="text-[#ffc9b8]">{full}</p>}
      {status === "error" && <p className="text-[#ffc2b0]">Your reply didn&apos;t go through. Check your connection and send it again.</p>}

      <button
        type="submit"
        disabled={attending === null || status === "sending" || (attending && closed)}
        className="inline-flex h-14 items-center rounded-full border border-[var(--wed-gold)] bg-[var(--wed-cream)] px-10 font-wed-display text-2xl font-semibold italic text-[var(--wed-wine)] transition-all duration-300 hover:-translate-y-1 hover:bg-[var(--wed-gold-light)] hover:shadow-[0_12px_40px_rgba(243,220,160,.45)] disabled:cursor-not-allowed disabled:opacity-40"
      >
        {status === "sending" ? "Sending…" : attending === false ? "Send my reply" : "Get my pass"}
      </button>
    </form>
  );
}
