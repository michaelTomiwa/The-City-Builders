import QRCode from "qrcode";

/** A QR code as one SVG path (one square per dark module), plus its size in modules. */
export function qrPath(text: string) {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: "M" });
  const n = modules.size;
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (modules.get(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return { d, size: n };
}

/** The QR as an SVG string (for <img src="data:..."> and the downloadable pass). */
export function qrSvg(text: string, ink = "#34060f", paper = "#fff3e8") {
  const { d, size } = qrPath(text);
  const q = 2; // quiet zone
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-q} ${-q} ${size + q * 2} ${size + q * 2}" shape-rendering="crispEdges"><rect x="${-q}" y="${-q}" width="${size + q * 2}" height="${size + q * 2}" fill="${paper}"/><path d="${d}" fill="${ink}"/></svg>`;
}

/** Eight characters, no 0/O or 1/I mix-ups, for a guest's pass. */
export function passCode() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => abc[b % abc.length]).join("");
}
