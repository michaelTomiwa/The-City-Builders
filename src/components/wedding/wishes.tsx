"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Pop } from "./motion";

export type Wish = { id: string; name: string; message: string; created_at: string };

const field =
  "w-full border-0 border-b border-[var(--wed-wine)]/25 bg-transparent px-0 py-2.5 text-xl text-[var(--wed-ink)] placeholder:text-[var(--wed-ink)]/40 focus:border-[var(--wed-wine)] focus:outline-none focus:ring-0";

/** Guests leave a prayer or a wish; it shows on the wall straight away. */
export function Wishes({ wedding, initial }: { wedding: string; initial: Wish[] }) {
  const [wishes, setWishes] = useState(initial);
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget;
    const form = new FormData(el);
    if ((form.get("website") as string)?.trim()) return;
    const name = String(form.get("name") ?? "").trim().slice(0, 120);
    const message = String(form.get("message") ?? "").trim().slice(0, 600);
    if (!name || !message) return;
    setStatus("sending");
    const { error } = await supabase.from("wedding_wishes").insert({ wedding, name, message });
    if (error) return setStatus("error");
    setWishes((w) => [{ id: `new-${Date.now()}`, name, message, created_at: new Date().toISOString() }, ...w]);
    el.reset();
    setStatus("idle");
  }

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16">
      <form onSubmit={submit} className="space-y-6 lg:sticky lg:top-10 lg:self-start">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
        <label className="block">
          <span className="font-wed-sans text-sm uppercase tracking-[0.18em] text-[var(--wed-ink)]/60">Your name</span>
          <input name="name" required maxLength={120} className={field} />
        </label>
        <label className="block">
          <span className="font-wed-sans text-sm uppercase tracking-[0.18em] text-[var(--wed-ink)]/60">Your prayer or wish for them</span>
          <textarea name="message" required maxLength={600} rows={4} className={`${field} resize-none`} placeholder="May your home be…" />
        </label>
        {status === "error" && <p className="text-[#a3223f]">Your wish didn&apos;t go through. Check your connection and send it again.</p>}
        <button
          type="submit"
          disabled={status === "sending"}
          className="inline-flex h-12 items-center rounded-full bg-[var(--wed-wine)] px-8 font-wed-sans font-medium text-[var(--wed-cream)] transition-colors hover:bg-[var(--wed-deep)] disabled:opacity-50"
        >
          {status === "sending" ? "Sending…" : "Add my wish"}
        </button>
      </form>

      {wishes.length ? (
        <ul className="columns-1 gap-6 sm:columns-2">
          {wishes.map((w, i) => (
            <Pop key={w.id} className="mb-6 break-inside-avoid rounded-2xl border-t-4 bg-[var(--wed-cream)] p-5 shadow-[0_16px_30px_-22px_rgba(52,6,15,.55)]" style={{ borderColor: i % 3 === 0 ? "var(--wed-wine)" : i % 3 === 1 ? "var(--wed-gold)" : "var(--wed-peach)" }}>
              <p className="font-wed-display text-2xl italic leading-snug text-[var(--wed-wine)]">“{w.message}”</p>
              <p className="mt-3 font-wed-caps text-xs tracking-[0.25em] text-[var(--wed-ink)]/60">{w.name.toUpperCase()}</p>
            </Pop>
          ))}
        </ul>
      ) : (
        <p className="font-wed-display text-2xl italic text-[var(--wed-ink)]/60">Be the first to write a prayer for the couple.</p>
      )}
    </div>
  );
}
