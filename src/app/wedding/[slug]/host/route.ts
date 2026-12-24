import { NextResponse } from "next/server";
import { getWedding } from "@/lib/wedding";
import { hostCookie, hostOk } from "@/lib/wedding-host";

/** The private host link: /wedding/<slug>/host?k=<key>. Unlocks the guest list and door check-in on this phone. */
export async function GET(req: Request, ctx: RouteContext<"/wedding/[slug]/host">) {
  const { slug } = await ctx.params;
  const w = getWedding(slug);
  const url = new URL(req.url);
  if (!w) return new NextResponse("Not found", { status: 404 });
  const key = url.searchParams.get("k")?.trim() ?? "";
  const to = new URL(`/wedding/${w.slug}/guests`, url);
  if (!(await hostOk(w.slug, key))) {
    to.searchParams.set("link", "invalid");
    return NextResponse.redirect(to, { headers: { "Cache-Control": "no-store" } });
  }
  const res = NextResponse.redirect(to, { headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
  res.cookies.set(hostCookie(w.slug), key, { httpOnly: true, secure: url.protocol === "https:", sameSite: "lax", path: `/wedding/${w.slug}`, maxAge: 60 * 60 * 24 * 180 });
  return res;
}
