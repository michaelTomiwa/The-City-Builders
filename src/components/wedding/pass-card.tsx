import { qrPath } from "@/lib/qr";
import { Crown } from "./motion";

export type PassInfo = {
  name: string;
  guests: number;
  events: string[]; // event names
  table: string | null;
  code: string;
  url: string;
  couple: string; // "Olalekan & Ayomide"
  date: string; // "Saturday 18 December 2027"
  hashtag: string;
};

/** The guest's gold-foil boarding pass: name, how many it admits, table, and a QR the ushers scan. */
export function PassCard({ p, className, notch = "var(--wed-deep)" }: { p: PassInfo; className?: string; notch?: string }) {
  const qr = qrPath(p.url);
  return (
    <div
      className={`relative overflow-hidden rounded-[22px] text-left shadow-[0_30px_80px_-30px_rgba(0,0,0,.6)] ${className ?? ""}`}
      style={{ background: "linear-gradient(135deg, #fbf5e6 0%, #f3e6c8 55%, #ead3a4 100%)" }}
    >
      {/* Top: wine satin band */}
      <div className="wed-satin relative px-6 pb-5 pt-5 text-[var(--wed-cream)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Crown className="h-4 w-8 text-[var(--wed-gold-light)]" />
            <span className="font-wed-caps text-[11px] tracking-[0.35em] text-[var(--wed-gold-light)]">VIP GUEST PASS</span>
          </div>
          <span className="font-wed-caps text-[11px] tracking-[0.25em] text-[var(--wed-gold-light)]/80">{p.code}</span>
        </div>
        <p className="wed-foil mt-2 inline-block pr-2 font-wed-script text-4xl leading-[1.2] sm:text-5xl">{p.couple}</p>
        <p className="mt-1.5 font-wed-sans text-sm text-[var(--wed-cream)]/75">{p.date}</p>
        <span
          className="pointer-events-none absolute inset-0"
          style={{ background: "linear-gradient(115deg, transparent 35%, rgba(255,240,200,.25) 50%, transparent 65%)" }}
          aria-hidden="true"
        />
      </div>

      {/* Perforation */}
      <div className="relative h-0">
        <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full" style={{ background: notch }} />
        <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full" style={{ background: notch }} />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-5 px-6 pb-6 pt-5">
        <div className="min-w-0">
          <p className="font-wed-sans text-[11px] uppercase tracking-[0.25em] text-[var(--wed-ink)]/60">Guest</p>
          <p className="break-words font-wed-display text-2xl font-semibold leading-tight text-[var(--wed-wine)] sm:text-3xl">{p.name}</p>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 font-wed-sans text-sm">
            <div>
              <dt className="text-[11px] uppercase tracking-[0.2em] text-[var(--wed-ink)]/60">Admits</dt>
              <dd className="font-wed-display text-2xl font-semibold leading-none lining-nums text-[var(--wed-wine)]">{p.guests}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.2em] text-[var(--wed-ink)]/60">Table</dt>
              <dd className="font-wed-display text-2xl font-semibold leading-none lining-nums text-[var(--wed-wine)]">{p.table || "TBA"}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[11px] uppercase tracking-[0.2em] text-[var(--wed-ink)]/60">For</dt>
              <dd className="text-[var(--wed-ink)]">{p.events.join(" · ") || "—"}</dd>
            </div>
          </dl>
        </div>
        <div className="rounded-xl bg-[var(--wed-cream)] p-2 ring-1 ring-[var(--wed-gold)]">
          <svg viewBox={`-1 -1 ${qr.size + 2} ${qr.size + 2}`} className="h-28 w-28 sm:h-32 sm:w-32" shapeRendering="crispEdges" role="img" aria-label={`QR code for pass ${p.code}`}>
            <path d={qr.d} fill="#2a0b22" />
          </svg>
        </div>
      </div>
      <p className="border-t border-dashed border-[var(--wed-gold)]/60 px-6 py-3 text-center font-wed-caps text-[11px] tracking-[0.3em] text-[var(--wed-ink)]/70">{p.hashtag.toUpperCase()}</p>
    </div>
  );
}
