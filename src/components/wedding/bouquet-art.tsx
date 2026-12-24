import type { ReactNode } from "react";

/* The couple's flowers: ivory and burgundy roses, sage leaves, peach and coral
   blooms, baby's breath and gold leaf. Plain SVG, so it can be drawn on the page
   (where Bloom animates each piece) and in the generated share images. */

export type BloomProps = { x: number; y: number; delay: number; kind: "rose" | "leaf" | "sprig"; children: ReactNode };
const Still = ({ children }: BloomProps) => <>{children}</>;

type Tone = "burgundy" | "ivory" | "peach" | "coral" | "plum";
const TONES: Record<Tone, [string, string, string]> = {
  // light, base, dark
  burgundy: ["#9a2b55", "#5a0f2e", "#2e0617"],
  ivory: ["#fffaf0", "#f3e6c8", "#c9b07e"],
  peach: ["#ffe1cc", "#f6b896", "#c97c5a"],
  coral: ["#ffb3a8", "#ee7c74", "#a8443f"],
  plum: ["#8d3a72", "#5e1a47", "#2a0b22"],
};

function Defs({ id }: { id: string }) {
  return (
    <defs>
      {(Object.keys(TONES) as Tone[]).map((t) => (
        <radialGradient key={t} id={`${id}-${t}`} cx="40%" cy="35%" r="75%">
          <stop offset="0" stopColor={TONES[t][0]} />
          <stop offset=".6" stopColor={TONES[t][1]} />
          <stop offset="1" stopColor={TONES[t][2]} />
        </radialGradient>
      ))}
      <linearGradient id={`${id}-leaf`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#b3bd87" />
        <stop offset=".6" stopColor="#8e9b63" />
        <stop offset="1" stopColor="#5c6740" />
      </linearGradient>
      <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff1c8" />
        <stop offset=".5" stopColor="#d6b36e" />
        <stop offset="1" stopColor="#8a6428" />
      </linearGradient>
    </defs>
  );
}

type Piece = { id: string; Bloom: (p: BloomProps) => ReactNode; delay: number };

function Rose({ x, y, r, tone, id, Bloom, delay }: Piece & { x: number; y: number; r: number; tone: Tone }) {
  const fill = `url(#${id}-${tone})`;
  const edge = TONES[tone][2];
  const lip = TONES[tone][0];
  return (
    <Bloom x={x} y={y} delay={delay} kind="rose">
      <g transform={`translate(${x} ${y})`}>
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx={0} cy={-r * 0.46} rx={r * 0.6} ry={r * 0.5} transform={`rotate(${a})`} fill={fill} stroke={edge} strokeOpacity=".45" strokeWidth={r * 0.025} />
        ))}
        {[36, 108, 180, 252, 324].map((a) => (
          <ellipse key={a} cx={0} cy={-r * 0.26} rx={r * 0.44} ry={r * 0.36} transform={`rotate(${a})`} fill={fill} stroke={edge} strokeOpacity=".5" strokeWidth={r * 0.025} />
        ))}
        <circle r={r * 0.34} fill={fill} />
        <path
          d={`M${r * 0.02} ${r * 0.02} C ${r * 0.16} ${-r * 0.1}, ${r * 0.22} ${r * 0.14}, 0 ${r * 0.2} S ${-r * 0.3} ${-r * 0.04}, 0 ${-r * 0.28} S ${r * 0.38} ${r * 0.04}, ${r * 0.1} ${r * 0.32}`}
          fill="none"
          stroke={edge}
          strokeOpacity=".7"
          strokeWidth={r * 0.04}
          strokeLinecap="round"
        />
        <path d={`M${-r * 0.5} ${-r * 0.7} q ${r * 0.5} ${-r * 0.25} ${r * 1} 0`} fill="none" stroke={lip} strokeOpacity=".7" strokeWidth={r * 0.03} strokeLinecap="round" />
      </g>
    </Bloom>
  );
}

function Leaf({ x, y, len: l, angle, id, gold = false, Bloom, delay }: Piece & { x: number; y: number; len: number; angle: number; gold?: boolean }) {
  return (
    <Bloom x={x} y={y} delay={delay} kind="leaf">
      <g transform={`translate(${x} ${y}) rotate(${angle})`}>
        <path d={`M0 0 C ${l * 0.3} ${-l * 0.32}, ${l * 0.75} ${-l * 0.28}, ${l} 0 C ${l * 0.75} ${l * 0.28}, ${l * 0.3} ${l * 0.32}, 0 0 Z`} fill={`url(#${id}-${gold ? "gold" : "leaf"})`} />
        <path d={`M${l * 0.05} 0 L ${l * 0.92} 0`} stroke={gold ? "#8a6428" : "#4c5634"} strokeOpacity=".55" strokeWidth={l * 0.02} />
      </g>
    </Bloom>
  );
}

const SPRIG = [
  [30, -6],
  [44, -14],
  [52, 2],
  [62, -8],
  [70, 6],
  [40, 8],
  [78, -4],
];
function Sprig({ x, y, angle, id, Bloom, delay }: Piece & { x: number; y: number; angle: number }) {
  return (
    <Bloom x={x} y={y} delay={delay} kind="sprig">
      <g transform={`translate(${x} ${y}) rotate(${angle})`}>
        <path d="M0 0 C 20 -4, 40 -2, 80 0" stroke="#8e9b63" strokeWidth="1.4" fill="none" />
        {SPRIG.map(([dx, dy], i) => (
          <circle key={i} cx={dx} cy={dy} r={3 + (i % 3)} fill={`url(#${id}-ivory)`} />
        ))}
      </g>
    </Bloom>
  );
}

/** A corner spray, drawn in a 420 x 420 box with the flowers gathered at the top left. */
export function BouquetArt({ id, Bloom = Still, delay = 0 }: { id: string; Bloom?: (p: BloomProps) => ReactNode; delay?: number }) {
  const p = (n: number) => ({ id, Bloom, delay: delay + n * 0.12 });
  return (
    <>
      <Defs id={id} />
      <Leaf {...p(0)} x={120} y={110} len={150} angle={-12} />
      <Leaf {...p(0)} x={110} y={120} len={140} angle={78} />
      <Leaf {...p(1)} x={200} y={70} len={110} angle={-35} gold />
      <Leaf {...p(1)} x={70} y={210} len={110} angle={115} gold />
      <Leaf {...p(2)} x={160} y={160} len={120} angle={30} />
      <Leaf {...p(2)} x={240} y={110} len={90} angle={10} />
      <Sprig {...p(3)} x={250} y={60} angle={-10} />
      <Sprig {...p(3)} x={60} y={260} angle={100} />
      <Sprig {...p(4)} x={200} y={190} angle={40} />
      <Rose {...p(3)} x={290} y={38} r={26} tone="peach" />
      <Rose {...p(3)} x={38} y={300} r={28} tone="burgundy" />
      <Rose {...p(2)} x={180} y={168} r={32} tone="coral" />
      <Rose {...p(1)} x={60} y={190} r={46} tone="ivory" />
      <Rose {...p(1)} x={196} y={62} r={44} tone="ivory" />
      <Rose {...p(0)} x={92} y={84} r={62} tone="burgundy" />
      <Rose {...p(4)} x={250} y={150} r={20} tone="plum" />
    </>
  );
}
