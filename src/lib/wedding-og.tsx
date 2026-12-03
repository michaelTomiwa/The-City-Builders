import { readFile } from "node:fs/promises";
import { join } from "node:path";

/* Shared pieces for the wedding's generated images (the share card and the guest pass). */

async function googleFont(family: string, axis: string) {
  try {
    const css = await fetch(`https://fonts.googleapis.com/css2?family=${family}:${axis}&display=swap`, { signal: AbortSignal.timeout(4000) }).then((r) => r.text());
    const url = css.match(/src: url\((.+?)\) format\('(?:truetype|opentype)'\)/)?.[1];
    return url ? await fetch(url, { signal: AbortSignal.timeout(4000) }).then((r) => r.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

export async function weddingFonts() {
  const [reg, ital, caps] = await Promise.all([
    googleFont("Cormorant+Garamond", "ital,wght@0,600"),
    googleFont("Cormorant+Garamond", "ital,wght@1,600"),
    googleFont("Cinzel", "wght@500"),
  ]);
  const fonts = [
    ...(reg ? [{ name: "Cormorant", data: reg, style: "normal" as const, weight: 600 as const }] : []),
    ...(ital ? [{ name: "Cormorant", data: ital, style: "italic" as const, weight: 600 as const }] : []),
    ...(caps ? [{ name: "Cinzel", data: caps, style: "normal" as const, weight: 500 as const }] : []),
  ];
  return fonts.length ? fonts : undefined;
}

/** The roses, tiara and baby's breath from the couple's stationery. */
export async function floralsSrc() {
  const data = await readFile(join(process.cwd(), "src/assets/wedding-florals.jpg"), "base64");
  return `data:image/jpeg;base64,${data}`;
}

export const WINE = "#65132a";
export const DEEP = "#34060f";
export const BLUSH = "#fbdcc3";
export const CREAM = "#fff3e8";
export const GOLD = "#c9a35a";
export const GOLD_LIGHT = "#f3dca0";
