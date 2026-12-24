"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { BouquetArt, type BloomProps } from "./bouquet-art";

const ease = [0.22, 1, 0.36, 1] as const;
const rand = (i: number, n: number) => {
  const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/* ---------- Ivory and burgundy roses ---------- */

function Bloom({ x, y, delay, kind, children }: BloomProps) {
  const from = kind === "rose" ? { scale: 0, rotate: -40, opacity: 0 } : kind === "leaf" ? { scale: 0, opacity: 0 } : { opacity: 0 };
  return (
    <motion.g
      style={{ transformOrigin: `${x}px ${y}px`, transformBox: "view-box" }}
      initial={from}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={{ duration: kind === "rose" ? 1.3 : 1.1, delay, ease }}
    >
      {children}
    </motion.g>
  );
}

/** A corner spray of ivory and burgundy roses that blooms in, piece by piece. */
export function Bouquet({ id, className, delay = 0, flip = false }: { id: string; className?: string; delay?: number; flip?: boolean }) {
  return (
    <svg viewBox="0 0 420 420" className={className} style={flip ? { transform: "scaleX(-1)" } : undefined} aria-hidden="true">
      <BouquetArt id={id} Bloom={Bloom} delay={delay} />
    </svg>
  );
}

/* ---------- Candles ---------- */

function Candle({ h, i, x }: { h: number; i: number; x: number }) {
  const r = (n: number) => Math.round(rand(i + 40, n) * 100) / 100;
  const top = 160 - h;
  return (
    <g transform={`translate(${x} 0)`}>
      {/* halo */}
      <motion.circle
        cx={0}
        cy={top - 16}
        r={34}
        fill="url(#candle-halo)"
        animate={{ opacity: [0.55, 0.95, 0.7, 1, 0.6], scale: [0.94, 1.06, 0.97, 1.08, 0.94] }}
        style={{ transformOrigin: `0px ${top - 16}px`, transformBox: "view-box" }}
        transition={{ duration: 2.2 + r(1) * 1.4, repeat: Infinity, ease: "easeInOut" }}
      />
      {/* body */}
      <rect x={-9} y={top} width={18} height={h} rx={3} fill="url(#candle-wax)" />
      <path d={`M-9 ${top + 3} q 4 ${8 + r(2) * 8} 7 0 q 3 ${6 + r(3) * 10} 6 0 q 3 6 5 0`} fill="#fffaf0" opacity=".9" />
      <line x1={0} y1={top} x2={0} y2={top - 5} stroke="#3a2a20" strokeWidth={1.4} />
      {/* flame */}
      <motion.path
        d={`M0 ${top - 26} C 6 ${top - 16}, 6 ${top - 6}, 0 ${top - 3} C -6 ${top - 6}, -6 ${top - 16}, 0 ${top - 26} Z`}
        fill="url(#candle-flame)"
        style={{ transformOrigin: `0px ${top - 3}px`, transformBox: "view-box" }}
        animate={{ scaleY: [1, 1.15, 0.92, 1.1, 1], scaleX: [1, 0.9, 1.05, 0.95, 1], skewX: [0, 4, -3, 2, 0] }}
        transition={{ duration: 1.2 + r(4) * 0.8, repeat: Infinity, ease: "easeInOut" }}
      />
      <ellipse cx={0} cy={top - 8} rx={2} ry={4} fill="#fffbe8" />
      {/* holder */}
      <ellipse cx={0} cy={160} rx={17} ry={4} fill="url(#candle-gold)" />
      <rect x={-13} y={156} width={26} height={8} rx={2} fill="url(#candle-gold)" />
    </g>
  );
}

/** A row of lit candles in gold holders. */
export function Candles({ className }: { className?: string }) {
  const heights = [62, 96, 128, 96, 62];
  return (
    <svg viewBox="-120 60 240 110" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="candle-halo">
          <stop offset="0" stopColor="#ffd98a" stopOpacity=".75" />
          <stop offset=".45" stopColor="#ffb85c" stopOpacity=".25" />
          <stop offset="1" stopColor="#ffb85c" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="candle-flame" cx="50%" cy="75%" r="70%">
          <stop offset="0" stopColor="#fffbe8" />
          <stop offset=".35" stopColor="#ffd36b" />
          <stop offset=".8" stopColor="#ee7c3a" />
          <stop offset="1" stopColor="#b0683a" stopOpacity=".2" />
        </radialGradient>
        <linearGradient id="candle-wax" x1="0" x2="1">
          <stop offset="0" stopColor="#d9c7a0" />
          <stop offset=".45" stopColor="#fbf5e6" />
          <stop offset="1" stopColor="#c9b07e" />
        </linearGradient>
        <linearGradient id="candle-gold" x1="0" x2="1">
          <stop offset="0" stopColor="#8a6428" />
          <stop offset=".5" stopColor="#f1dda8" />
          <stop offset="1" stopColor="#8a6428" />
        </linearGradient>
      </defs>
      {heights.map((h, i) => (
        <Candle key={i} i={i} h={h * 0.75} x={(i - 2) * 44} />
      ))}
    </svg>
  );
}

/** Gold embers drifting up from the candles. */
export function Embers({ count = 26, className = "absolute inset-0 -z-[1]" }: { count?: number; className?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOn(true), 0);
    return () => clearTimeout(t);
  }, []);
  if (!on) return null;
  return (
    <div className={`pointer-events-none overflow-hidden ${className}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const r = (n: number) => rand(i + 900, n);
        const size = 2 + r(1) * 4;
        return (
          <motion.span
            key={i}
            className="absolute rounded-full"
            style={{
              left: `${r(2) * 100}%`,
              bottom: -10,
              width: size,
              height: size,
              background: "#ffd98a",
              boxShadow: `0 0 ${6 + size * 2}px ${size}px rgba(255, 190, 100, .55)`,
            }}
            animate={{ y: [0, -(500 + r(3) * 500)], x: [0, (r(4) - 0.5) * 120, (r(5) - 0.5) * 160], opacity: [0, 1, 0.8, 0] }}
            transition={{ duration: 7 + r(6) * 8, repeat: Infinity, delay: r(7) * 10, ease: "easeOut" }}
          />
        );
      })}
    </div>
  );
}

/** A gold filigree corner for frames. */
export function Filigree({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
      <path d="M4 76 V 20 Q 4 4 20 4 H 76" />
      <path d="M10 76 V 26 Q 10 10 26 10 H 76" opacity=".5" />
      <path d="M20 20 c 10 -2 16 4 12 12 c -3 6 -12 4 -10 -2 c 1 -4 6 -4 7 -1" />
      <path d="M36 12 c 6 4 14 4 20 0" />
      <path d="M12 36 c 4 6 4 14 0 20" />
      <circle cx="20" cy="20" r="2" fill="currentColor" />
    </svg>
  );
}
