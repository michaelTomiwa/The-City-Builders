import { ImageResponse } from "next/og";
import { eventLabel, getWedding } from "@/lib/wedding";
import { BLUSH, floralsSrc, GOLD, GOLD_LIGHT, VELVET, weddingFonts } from "@/lib/wedding-og";

/* The card WhatsApp shows when the invitation link is shared: deep plum by candlelight, ivory and burgundy roses, gold script. */

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Wedding invitation";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const w = getWedding((await params).slug);
  const fonts = await weddingFonts();
  const florals = floralsSrc();
  const main = w ? (w.events.find((e) => e.id === w.mainEvent) ?? w.events[0]) : null;
  const d = main ? eventLabel(main) : null;
  const rule = (
    <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 18 }}>
      <div style={{ width: 120, height: 1.5, background: GOLD }} />
      <div style={{ width: 10, height: 10, background: GOLD, transform: "rotate(45deg)" }} />
      <div style={{ width: 120, height: 1.5, background: GOLD }} />
    </div>
  );
  const name = { fontFamily: "Pinyon", fontSize: 104, lineHeight: 1.15, color: GOLD_LIGHT, display: "flex" };

  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: "flex", position: "relative", backgroundImage: VELVET, fontFamily: "Cormorant", color: BLUSH }}>
        <img src={florals} height={340} width={340} alt="" style={{ position: "absolute", left: -20, top: -20 }} />
        <img src={florals} height={340} width={340} alt="" style={{ position: "absolute", right: -20, top: -20, transform: "scaleX(-1)" }} />
        <div style={{ position: "absolute", left: 20, top: 20, width: 1160, height: 590, border: `2px solid ${GOLD}`, display: "flex" }} />
        <div style={{ position: "absolute", left: 30, top: 30, width: 1140, height: 570, border: `1px solid rgba(214,179,110,.45)`, display: "flex" }} />
        <div style={{ position: "absolute", left: 250, top: 0, width: 700, height: 630, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <div style={{ fontFamily: "Cinzel", fontSize: 18, letterSpacing: 8, color: GOLD }}>TOGETHER WITH THEIR FAMILIES</div>
          <div style={{ ...name, marginTop: 10 }}>{w?.bride ?? "Wedding"}</div>
          <div style={{ fontSize: 54, fontStyle: "italic", color: BLUSH, lineHeight: 0.8, display: "flex" }}>&</div>
          <div style={name}>{w?.groom ?? ""}</div>
          {rule}
          {d && <div style={{ fontSize: 34, marginTop: 14 }}>{`${d.weekday}, ${d.day} ${d.month} ${d.year} · ${w?.city ?? ""}`}</div>}
          <div style={{ fontFamily: "Cinzel", fontSize: 16, letterSpacing: 6, marginTop: 14, color: GOLD }}>CLASSIC • ELEGANT • TIMELESS</div>
        </div>
      </div>
    ),
    { ...size, fonts }
  );
}
