import { Fragment, isValidElement, type ReactNode } from "react";
import { BouquetArt } from "@/components/wedding/bouquet-art";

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
  const [reg, ital, caps, script] = await Promise.all([
    googleFont("Cormorant+Garamond", "ital,wght@0,600"),
    googleFont("Cormorant+Garamond", "ital,wght@1,600"),
    googleFont("Cinzel", "wght@500"),
    googleFont("Pinyon+Script", "wght@400"),
  ]);
  const fonts = [
    ...(reg ? [{ name: "Cormorant", data: reg, style: "normal" as const, weight: 600 as const }] : []),
    ...(ital ? [{ name: "Cormorant", data: ital, style: "italic" as const, weight: 600 as const }] : []),
    ...(caps ? [{ name: "Cinzel", data: caps, style: "normal" as const, weight: 500 as const }] : []),
    ...(script ? [{ name: "Pinyon", data: script, style: "normal" as const, weight: 400 as const }] : []),
  ];
  return fonts.length ? fonts : undefined;
}

/** Writes plain SVG elements (and the small components that draw them) out as markup. */
function toSvg(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (Array.isArray(node)) return node.map(toSvg).join("");
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (!isValidElement(node)) return "";
  const { children, ...props } = node.props as Record<string, unknown> & { children?: ReactNode };
  if (node.type === Fragment) return toSvg(children);
  if (typeof node.type === "function") return toSvg((node.type as (p: unknown) => ReactNode)(node.props));
  const attrs = Object.entries(props)
    .filter(([, v]) => v != null)
    .map(([k, v]) => ` ${k === "viewBox" ? k : k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${String(v).replace(/"/g, "&quot;")}"`)
    .join("");
  return `<${node.type as string}${attrs}>${toSvg(children)}</${node.type as string}>`;
}

/** The couple's ivory and burgundy roses as an SVG picture (the same art the page draws). */
export function floralsSrc() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 420" width="420" height="420">${toSvg(<BouquetArt id="og" />)}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

export const PLUM = "#5e1a47";
export const WINE = "#5a0f2e"; // burgundy
export const DEEP = "#2a0b22";
export const BLUSH = "#f3e6c8"; // ivory
export const CREAM = "#fbf5e6";
export const GOLD = "#d6b36e";
export const GOLD_LIGHT = "#f1dda8";
export const BRONZE = "#b0683a";
export const VELVET = "radial-gradient(circle at 50% 40%, #5a1a4b 0%, #3d1031 45%, #2a0b22 100%)";
