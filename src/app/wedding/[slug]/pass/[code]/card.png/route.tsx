/* eslint-disable @next/next/no-img-element -- this draws an image file, not a page */
import { ImageResponse } from "next/og";
import { qrSvg } from "@/lib/qr";
import { absolute } from "@/lib/seo";
import { loadPass, passDate } from "@/lib/wedding-pass";
import { BLUSH, CREAM, DEEP, floralsSrc, GOLD, GOLD_LIGHT, weddingFonts, WINE } from "@/lib/wedding-og";

/** The guest pass as a picture to keep in the phone's photos. */
export async function GET(_req: Request, ctx: RouteContext<"/wedding/[slug]/pass/[code]/card.png">) {
  const { slug, code } = await ctx.params;
  const found = await loadPass(slug, code);
  if (!found) return new Response("Not found", { status: 404 });
  const { w, pass } = found;
  const CODE = code.toUpperCase();
  const [fonts, florals] = await Promise.all([weddingFonts(), floralsSrc()]);
  const qr = `data:image/svg+xml;base64,${Buffer.from(qrSvg(absolute(`/wedding/${w.slug}/pass/${CODE}`), DEEP, CREAM)).toString("base64")}`;
  const events = w.events.filter((e) => pass.events.includes(e.id)).map((e) => e.name).join("  ·  ");
  const label = { fontFamily: "Cinzel", fontSize: 22, letterSpacing: 5, color: "#8a5a3a" };

  return new ImageResponse(
    (
      <div style={{ width: 1080, height: 1500, display: "flex", flexDirection: "column", alignItems: "center", background: BLUSH, fontFamily: "Cormorant", color: WINE, position: "relative" }}>
        <img src={florals} width={170} height={293} alt="" style={{ position: "absolute", left: 0, top: 0 }} />
        <img src={florals} width={170} height={293} alt="" style={{ position: "absolute", right: 0, top: 0, transform: "scaleX(-1)" }} />
        <div style={{ position: "absolute", left: 24, top: 24, width: 1032, height: 1452, border: `2px solid ${GOLD}`, display: "flex" }} />
        <div style={{ marginTop: 120, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ ...label, letterSpacing: 10 }}>VIP GUEST PASS</div>
          <div style={{ fontSize: 66, fontStyle: "italic", marginTop: 16 }}>{`${w.bride} & ${w.groom}`}</div>
          <div style={{ fontSize: 34, marginTop: 4 }}>{passDate(w)}</div>
        </div>
        <div style={{ marginTop: 70, width: 860, display: "flex", flexDirection: "column", background: CREAM, borderRadius: 36, border: `2px solid ${GOLD}`, overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: WINE, color: GOLD_LIGHT, padding: "26px 44px" }}>
            <div style={{ fontFamily: "Cinzel", fontSize: 26, letterSpacing: 6 }}>{`ADMIT ${pass.guests}`}</div>
            <div style={{ fontFamily: "Cinzel", fontSize: 26, letterSpacing: 6 }}>{CODE}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "40px 44px 46px" }}>
            <div style={label}>GUEST</div>
            <div style={{ fontSize: 78, fontStyle: "italic", lineHeight: 1.05, textAlign: "center" }}>{pass.name}</div>
            <img src={qr} width={420} height={420} alt="" style={{ marginTop: 30 }} />
            <div style={{ display: "flex", gap: 80, marginTop: 30 }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div style={label}>TABLE</div>
                <div style={{ fontSize: 56 }}>{pass.table_no || "TBA"}</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div style={label}>GUESTS</div>
                <div style={{ fontSize: 56 }}>{String(pass.guests)}</div>
              </div>
            </div>
            <div style={{ fontSize: 30, marginTop: 14, textAlign: "center" }}>{events}</div>
          </div>
        </div>
        <div style={{ ...label, marginTop: 56, letterSpacing: 8 }}>{w.hashtag.toUpperCase()}</div>
      </div>
    ),
    { width: 1080, height: 1500, fonts, headers: { "Cache-Control": "private, no-store" } }
  );
}
