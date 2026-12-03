import { ImageResponse } from "next/og";
import { eventLabel, getWedding } from "@/lib/wedding";
import { BLUSH, floralsSrc, GOLD, weddingFonts, WINE } from "@/lib/wedding-og";

/* The card WhatsApp shows when the invitation link is shared: blush card stock, the couple's roses, gold rules. */

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Wedding invitation";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const w = getWedding((await params).slug);
  const [fonts, florals] = await Promise.all([weddingFonts(), floralsSrc()]);
  const main = w ? (w.events.find((e) => e.id === w.mainEvent) ?? w.events[0]) : null;
  const d = main ? eventLabel(main) : null;
  const rule = (
    <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 22 }}>
      <div style={{ width: 120, height: 1.5, background: GOLD }} />
      <div style={{ width: 10, height: 10, background: GOLD, transform: "rotate(45deg)" }} />
      <div style={{ width: 120, height: 1.5, background: GOLD }} />
    </div>
  );

  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: "flex", position: "relative", background: BLUSH, fontFamily: "Cormorant", color: WINE }}>
        <img src={florals} height={630} width={365} alt="" style={{ position: "absolute", left: 0, top: 0 }} />
        <img src={florals} height={630} width={365} alt="" style={{ position: "absolute", right: 0, top: 0, transform: "scaleX(-1)" }} />
        <div style={{ position: "absolute", left: 20, top: 20, width: 1160, height: 590, border: `2px solid ${GOLD}`, display: "flex" }} />
        <div style={{ position: "absolute", left: 300, top: 0, width: 600, height: 630, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: `linear-gradient(90deg, rgba(251,220,195,0) 0%, ${BLUSH} 14%, ${BLUSH} 86%, rgba(251,220,195,0) 100%)` }}>
          <div style={{ fontFamily: "Cinzel", fontSize: 20, letterSpacing: 8, color: "#8a5a3a" }}>TOGETHER WITH THEIR FAMILIES</div>
          <div style={{ fontSize: 96, fontStyle: "italic", lineHeight: 1, marginTop: 24 }}>{w?.bride ?? "Wedding"}</div>
          <div style={{ fontSize: 70, fontStyle: "italic", color: GOLD, lineHeight: 1 }}>&</div>
          <div style={{ fontSize: 96, fontStyle: "italic", lineHeight: 1 }}>{w?.groom ?? ""}</div>
          {rule}
          {d && <div style={{ fontSize: 34, marginTop: 18 }}>{`${d.weekday}, ${d.day} ${d.month} ${d.year}`}</div>}
          {w && <div style={{ fontFamily: "Cinzel", fontSize: 18, letterSpacing: 5, marginTop: 18, color: "#8a5a3a" }}>{w.hashtag.toUpperCase()}</div>}
        </div>
      </div>
    ),
    { ...size, fonts }
  );
}
