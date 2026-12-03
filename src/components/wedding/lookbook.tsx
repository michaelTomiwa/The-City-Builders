"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import type { Fabric } from "@/lib/wedding";

/** Lightens (amt > 0) or darkens (amt < 0) a hex colour. */
function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.round(Math.min(255, Math.max(0, amt > 0 ? c + (255 - c) * amt : c * (1 + amt))));
  const r = f(n >> 16),
    g = f((n >> 8) & 255),
    b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** A close-up of the fabric in one shade: lace, damask or satin. */
export function FabricView({ texture, hex, id }: { texture: Fabric["texture"]; hex: string; id: string }) {
  const light = shade(hex, 0.35);
  const dark = shade(hex, -0.3);
  if (texture === "satin") {
    return (
      <div className="absolute inset-0" style={{ background: `repeating-linear-gradient(110deg, ${dark} 0px, ${hex} 60px, ${light} 110px, ${hex} 160px, ${dark} 230px)` }}>
        <motion.div
          className="absolute inset-0"
          style={{ background: "linear-gradient(110deg, transparent 35%, rgba(255,255,255,.35) 50%, transparent 65%)" }}
          animate={{ x: ["-70%", "70%"] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut", repeatDelay: 0.6 }}
        />
      </div>
    );
  }
  if (texture === "lace") {
    return (
      <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <pattern id={`${id}-mesh`} width="8" height="8" patternUnits="userSpaceOnUse">
            <path d="M0 4h8M4 0v8" stroke={light} strokeWidth=".6" opacity=".55" />
          </pattern>
          <pattern id={`${id}-lace`} width="90" height="90" patternUnits="userSpaceOnUse">
            <g fill="none" stroke={light} strokeWidth="2.2" strokeLinecap="round">
              {Array.from({ length: 6 }, (_, i) => (
                <ellipse key={i} cx="45" cy="30" rx="7" ry="15" transform={`rotate(${i * 60} 45 45)`} />
              ))}
              <circle cx="45" cy="45" r="5" fill={light} />
              <path d="M0 90 q22-18 45 0 t45 0 M0 0 q22 18 45 0 t45 0" strokeWidth="1.6" />
              <circle cx="0" cy="45" r="3" fill={light} />
              <circle cx="90" cy="45" r="3" fill={light} />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={hex} />
        <rect width="100%" height="100%" fill={`url(#${id}-mesh)`} />
        <rect width="100%" height="100%" fill={`url(#${id}-lace)`} />
      </svg>
    );
  }
  return (
    <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <pattern id={`${id}-damask`} width="120" height="150" patternUnits="userSpaceOnUse">
          <g fill={light} opacity=".55">
            <path d="M60 10 C 80 35, 95 50, 60 75 C 25 50, 40 35, 60 10 Z" />
            <path d="M60 75 C 90 80, 105 105, 60 140 C 15 105, 30 80, 60 75 Z" opacity=".7" />
            <circle cx="60" cy="75" r="6" />
            <path d="M0 0 C 15 20, 15 40, 0 60 M120 0 C 105 20, 105 40, 120 60" fill="none" stroke={light} strokeWidth="2" />
          </g>
          <g fill={dark} opacity=".5">
            <circle cx="0" cy="75" r="4" />
            <circle cx="120" cy="75" r="4" />
          </g>
        </pattern>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".18" />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".18" />
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill={hex} />
      <rect width="100%" height="100%" fill={`url(#${id}-damask)`} />
      <rect width="100%" height="100%" fill={`url(#${id}-sheen)`} />
    </svg>
  );
}

const pill = "inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 font-wed-sans text-[15px] font-medium transition hover:-translate-y-0.5";

export function Lookbook({ fabrics, whatsapp, paystack, orderBy, couple }: { fabrics: Fabric[]; whatsapp: string; paystack: string; orderBy?: string; couple: string }) {
  const [fi, setFi] = useState(0);
  const [si, setSi] = useState(0);
  const f = fabrics[fi];
  const s = f.shades[Math.min(si, f.shades.length - 1)];
  const phone = whatsapp.replace(/\D/g, "");
  const message = `Hello! I'd like to order the ${f.name} aso-ebi (${s.name}) for ${couple}'s wedding. My name is `;

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center">
      {/* The fabric itself */}
      <div className="relative">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={`${f.id}-${s.hex}`}
            className="relative aspect-[4/5] overflow-hidden rounded-[32px] shadow-[0_40px_80px_-30px_rgba(52,6,15,.6)] sm:aspect-[5/5]"
            initial={{ clipPath: "inset(0 0 100% 0 round 32px)", scale: 1.06 }}
            animate={{ clipPath: "inset(0 0 0% 0 round 32px)", scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
            whileHover={{ rotate: -1, scale: 1.015 }}
          >
            <FabricView texture={f.texture} hex={s.hex} id={`look-${f.id}`} />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent p-6 pt-20 text-white">
              <p className="font-wed-caps text-xs tracking-[0.3em] text-[var(--wed-gold-light)]">{f.texture.toUpperCase()}</p>
              <p className="font-wed-display text-3xl font-semibold italic">{s.name}</p>
            </div>
          </motion.div>
        </AnimatePresence>
        <motion.span
          className="absolute -top-3 right-2 flex h-24 w-24 sm:-right-3 items-center justify-center rounded-full text-center font-wed-caps text-[10px] leading-tight tracking-[0.15em] text-[var(--wed-deep)] shadow-lg"
          style={{ background: "radial-gradient(circle at 35% 30%, #fff1c8, #c9a35a 70%)" }}
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          aria-hidden="true"
        >
          ASO · EBI
          <br />
          2027
        </motion.span>
      </div>

      {/* Who wears what, and ordering */}
      <div>
        <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Your group">
          {fabrics.map((x, i) => (
            <button
              key={x.id}
              role="radio"
              aria-checked={i === fi}
              onClick={() => {
                setFi(i);
                setSi(0);
              }}
              className={`group flex items-center justify-between rounded-2xl border px-5 py-4 text-left transition ${i === fi ? "border-[var(--wed-wine)] bg-[var(--wed-cream)] shadow-[0_14px_30px_-18px_rgba(52,6,15,.6)]" : "border-[var(--wed-wine)]/20 hover:border-[var(--wed-wine)]/50"}`}
            >
              <span>
                <span className="block font-wed-sans text-xs uppercase tracking-[0.2em] text-[var(--wed-ink)]/60">{x.for}</span>
                <span className="block font-wed-display text-2xl font-semibold text-[var(--wed-wine)]">{x.name}</span>
              </span>
              <span className="flex -space-x-2">
                {x.shades.map((c) => (
                  <span key={c.hex} className="h-7 w-7 rounded-full border-2 border-[var(--wed-cream)]" style={{ background: c.hex }} />
                ))}
              </span>
            </button>
          ))}
        </div>

        <p className="mt-6 font-wed-sans text-xs uppercase tracking-[0.2em] text-[var(--wed-ink)]/60">Shade</p>
        <div className="mt-2 flex flex-wrap gap-3">
          {f.shades.map((c, i) => (
            <button
              key={c.hex}
              onClick={() => setSi(i)}
              aria-pressed={i === si}
              className={`flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-4 transition ${i === si ? "border-[var(--wed-wine)] bg-[var(--wed-cream)]" : "border-[var(--wed-wine)]/20"}`}
            >
              <motion.span className="h-8 w-8 rounded-full shadow-inner" style={{ background: c.hex }} animate={{ scale: i === si ? 1.1 : 1 }} />
              <span className="text-lg">{c.name}</span>
            </button>
          ))}
        </div>

        {(f.price || f.note) && (
          <p className="mt-5 text-lg text-[var(--wed-ink)]/80">
            {f.price}
            {f.price && f.note ? " · " : ""}
            {f.note}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          {phone ? (
            <a href={`https://wa.me/${phone}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className={`${pill} bg-[#1fa855] text-white`}>
              Order on WhatsApp
            </a>
          ) : (
            <span className={`${pill} cursor-not-allowed border border-dashed border-[var(--wed-wine)]/40 text-[var(--wed-ink)]/60`}>WhatsApp orders open soon</span>
          )}
          {paystack ? (
            <a href={paystack} target="_blank" rel="noopener noreferrer" className={`${pill} bg-[#0ba4db] text-white`}>
              Pay with Paystack
            </a>
          ) : (
            <span className={`${pill} cursor-not-allowed border border-dashed border-[var(--wed-wine)]/40 text-[var(--wed-ink)]/60`}>Paystack link coming</span>
          )}
        </div>
        {orderBy && <p className="mt-3 font-wed-sans text-sm text-[var(--wed-ink)]/60">Please order by {orderBy} so the tailors have time.</p>}
      </div>
    </div>
  );
}
