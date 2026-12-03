"use client";

import { useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { savePass, usePass, type SavedPass } from "@/lib/wedding-guest";

/** Shows its children only to guests with a pass on this phone; otherwise, how to get one. */
export function PassGate({ wedding, what, children }: { wedding: string; what: string; children: (pass: SavedPass) => ReactNode }) {
  const pass = usePass(wedding);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (pass) return <>{children(pass)}</>;

  async function use(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const c = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{8}$/.test(c)) return setError("A pass code is 8 letters and numbers.");
    setBusy(true);
    const { data } = await supabase.rpc("wedding_pass", { p_code: c });
    setBusy(false);
    const row = (Array.isArray(data) ? data[0] : data) as { wedding: string; name: string; attending: boolean } | undefined;
    if (!row || row.wedding !== wedding || !row.attending) return setError("We couldn't find that pass. Check the code on your pass.");
    savePass(wedding, { code: c, name: row.name });
  }

  return (
    <div className="rounded-[28px] border border-dashed border-[var(--wed-gold)] bg-[var(--wed-cream)]/70 p-7 sm:p-9">
      <p className="font-wed-display text-3xl font-semibold italic text-[var(--wed-wine)]">Guests with a pass only</p>
      <p className="mt-2 max-w-md text-lg text-[var(--wed-ink)]/80">
        {what} Reply yes to the invitation and your pass unlocks it on this phone.
      </p>
      <a href="#rsvp" className="mt-5 inline-flex h-12 items-center rounded-full bg-[var(--wed-wine)] px-6 font-wed-sans font-medium text-[var(--wed-cream)] transition hover:bg-[var(--wed-deep)]">
        Reply to the invitation
      </a>
      <form onSubmit={use} className="mt-6 flex max-w-sm gap-2 font-wed-sans">
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Already replied? Pass code" maxLength={8} className="h-11 min-w-0 flex-1 rounded-full border border-[var(--wed-wine)]/30 bg-white/70 px-4 uppercase tracking-widest placeholder:normal-case placeholder:tracking-normal focus:border-[var(--wed-wine)] focus:outline-none focus:ring-0" />
        <button disabled={busy} className="h-11 rounded-full border border-[var(--wed-wine)] px-4 text-[var(--wed-wine)] disabled:opacity-50">
          {busy ? "…" : "Use it"}
        </button>
      </form>
      {error && <p className="mt-2 font-wed-sans text-sm text-[#a3223f]">{error}</p>}
    </div>
  );
}
