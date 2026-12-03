"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { deviceId } from "@/lib/wedding-guest";

type Photo = { id: string; path: string; name: string | null; created_at: string };

const BUCKET = "wedding-pov";
const publicUrl = (path: string) => supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;

/** Develops a photo like a disposable film camera: warm, contrasty, grainy, vignetted, with a date stamp. */
async function develop(file: File, stamp: string) {
  const bmp = await createImageBitmap(file);
  const max = 1600;
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * k),
    h = Math.round(bmp.height * k);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.filter = "sepia(0.28) saturate(1.25) contrast(1.12) brightness(1.04)";
  g.drawImage(bmp, 0, 0, w, h);
  g.filter = "none";
  // Warm wash and a light leak from one corner.
  g.globalCompositeOperation = "soft-light";
  g.fillStyle = "rgba(255,170,110,.35)";
  g.fillRect(0, 0, w, h);
  const leak = g.createRadialGradient(w * 0.95, h * 0.05, 0, w * 0.95, h * 0.05, Math.max(w, h) * 0.6);
  leak.addColorStop(0, "rgba(255,120,60,.55)");
  leak.addColorStop(1, "rgba(255,120,60,0)");
  g.globalCompositeOperation = "screen";
  g.fillStyle = leak;
  g.fillRect(0, 0, w, h);
  // Vignette.
  g.globalCompositeOperation = "multiply";
  const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(40,10,10,.55)");
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "source-over";
  // Grain.
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 26;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  // Orange date stamp, bottom right.
  const size = Math.round(Math.min(w, h) * 0.045);
  g.font = `bold ${size}px "Courier New", monospace`;
  g.textAlign = "right";
  g.fillStyle = "rgba(255,140,40,.92)";
  g.shadowColor = "rgba(255,90,0,.8)";
  g.shadowBlur = size * 0.4;
  g.fillText(stamp, w - size, h - size);
  return new Promise<Blob>((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error("Could not develop the photo"))), "image/jpeg", 0.86));
}

export function PovCamera({ wedding, shots, opens, reveal, stamp, opensLabel, revealLabel }: { wedding: string; shots: number; opens: string; reveal: string; stamp: string; opensLabel: string; revealLabel: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [now, setNow] = useState<number | null>(null);
  const [used, setUsed] = useState(0);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(0);
  const [last, setLast] = useState<{ url: string; test: boolean } | null>(null);
  const [error, setError] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [total, setTotal] = useState(0);

  const isOpen = now !== null && now >= Date.parse(opens);
  const unlocked = now !== null && (reveal === "live" || now >= Date.parse(reveal));
  const left = Math.max(0, shots - used);

  useEffect(() => {
    const t = setTimeout(() => {
      setNow(Date.now());
      try {
        setName(localStorage.getItem("wedding:camera-name") ?? "");
      } catch {}
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (now === null) return;
    let live = true;
    (async () => {
      const [{ data: count }, { data, count: n }] = await Promise.all([
        supabase.rpc("wedding_shots", { p_wedding: wedding, p_device: deviceId() }),
        supabase.from("wedding_photos").select("id, path, name, created_at", { count: "exact" }).eq("wedding", wedding).order("created_at", { ascending: false }).limit(unlocked ? 60 : 1),
      ]);
      if (!live) return;
      if (typeof count === "number") setUsed(count);
      setTotal(n ?? 0);
      if (unlocked) setPhotos((data ?? []) as Photo[]);
    })();
    return () => {
      live = false;
    };
  }, [now, wedding, unlocked]);

  async function shoot(file: File) {
    setError("");
    setBusy(true);
    setFlash((f) => f + 1);
    try {
      const blob = await develop(file, stamp);
      const url = URL.createObjectURL(blob);
      if (!isOpen) {
        setLast({ url, test: true });
        return;
      }
      if (left <= 0) throw new Error("This camera is out of film.");
      const device = deviceId();
      const path = `${wedding}/${device}/${crypto.randomUUID()}.jpg`;
      const up = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg" });
      if (up.error) throw new Error(up.error.message.includes("row-level") ? "This camera is out of film." : "The photo didn't upload. Check your connection and try again.");
      const { error: e } = await supabase.from("wedding_photos").insert({ wedding, device, name: name.trim().slice(0, 60) || null, path });
      if (e) throw new Error(e.message.includes("film") ? "This camera is out of film." : "The photo didn't save. Try again.");
      setUsed((u) => u + 1);
      setTotal((t) => t + 1);
      setLast({ url, test: false });
      if (unlocked) setPhotos((p) => [{ id: path, path, name: name || null, created_at: new Date().toISOString() }, ...p]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start">
      <div>
        {/* The disposable camera */}
        <motion.div className="relative mx-auto w-full max-w-sm" whileHover={{ rotate: -2 }} transition={{ type: "spring", stiffness: 200, damping: 12 }}>
          <div className="wed-satin relative overflow-hidden rounded-[26px] p-5 shadow-[0_30px_60px_-20px_rgba(52,6,15,.7)]">
            <div className="flex items-start justify-between">
              <div className="h-12 w-20 rounded-lg border-2 border-[var(--wed-gold)]/70 bg-gradient-to-br from-white/80 to-white/30" />
              <div className="rounded-md bg-black/40 px-3 py-1 text-center font-mono text-[var(--wed-gold-light)]">
                <p className="text-[10px] tracking-widest opacity-70">FILM</p>
                <p className="text-2xl tabular-nums leading-none">{String(isOpen ? left : shots).padStart(2, "0")}</p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-5">
              <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2a2a2a] to-black ring-4 ring-[var(--wed-gold)]/70">
                <div className="h-16 w-16 rounded-full bg-[radial-gradient(circle_at_35%_35%,#5b6b8a,#0b0f1a_60%)]" />
                <span className="absolute left-7 top-7 h-3 w-3 rounded-full bg-white/50 blur-[1px]" />
              </div>
              <div>
                <p className="font-wed-caps text-[11px] tracking-[0.3em] text-[var(--wed-gold-light)]">POV CAM</p>
                <p className="font-wed-display text-2xl font-semibold italic leading-tight text-[var(--wed-cream)]">{shots} exposures</p>
                <p className="font-wed-sans text-xs text-[var(--wed-cream)]/60">one roll per phone</p>
              </div>
            </div>
            <AnimatePresence>
              {flash > 0 && <motion.div key={flash} className="pointer-events-none absolute inset-0 bg-white" initial={{ opacity: 0.95 }} animate={{ opacity: 0 }} transition={{ duration: 0.7 }} />}
            </AnimatePresence>
          </div>
        </motion.div>

        <label className="mx-auto mt-6 block max-w-sm">
          <span className="font-wed-sans text-xs uppercase tracking-[0.2em] text-[var(--wed-ink)]/60">Your name on the photos (optional)</span>
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              try {
                localStorage.setItem("wedding:camera-name", e.target.value);
              } catch {}
            }}
            maxLength={60}
            className="mt-1 w-full border-0 border-b border-[var(--wed-wine)]/30 bg-transparent px-0 py-2 text-xl focus:border-[var(--wed-wine)] focus:outline-none focus:ring-0"
          />
        </label>

        <input ref={input} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void shoot(f);
        }} />
        <div className="mx-auto mt-6 max-w-sm">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            disabled={busy || (isOpen && left <= 0)}
            onClick={() => input.current?.click()}
            className="flex h-16 w-full items-center justify-center gap-3 rounded-full bg-[var(--wed-wine)] font-wed-display text-2xl font-semibold italic text-[var(--wed-cream)] shadow-[0_14px_30px_-12px_rgba(52,6,15,.7)] transition hover:bg-[var(--wed-deep)] disabled:opacity-50"
          >
            <span className="h-5 w-5 rounded-full border-4 border-[var(--wed-gold-light)]" />
            {busy ? "Developing…" : isOpen ? (left > 0 ? "Take a photo" : "Out of film") : "Try a test shot"}
          </motion.button>
          <p className="mt-3 text-center font-wed-sans text-sm text-[var(--wed-ink)]/70">
            {isOpen ? `${left} of ${shots} shots left on this phone. No app needed.` : `The camera opens ${opensLabel}. Until then, test shots stay on your phone.`}
          </p>
          {error && <p className="mt-2 text-center font-wed-sans text-sm text-[#a3223f]">{error}</p>}
        </div>

        <AnimatePresence>
          {last && (
            <motion.figure
              key={last.url}
              className="mx-auto mt-8 w-64 rotate-[-3deg] bg-white p-3 pb-10 shadow-[0_20px_40px_-15px_rgba(0,0,0,.45)]"
              initial={{ y: -80, opacity: 0, rotate: -12 }}
              animate={{ y: 0, opacity: 1, rotate: -3 }}
              transition={{ type: "spring", stiffness: 120, damping: 14 }}
            >
              <motion.img src={last.url} alt="Your latest shot" className="aspect-square w-full object-cover" initial={{ filter: "brightness(2.2) blur(6px)" }} animate={{ filter: "brightness(1) blur(0px)" }} transition={{ duration: 2.4 }} />
              <figcaption className="mt-2 text-center font-wed-display text-lg italic text-black/70">{last.test ? "Test shot (not shared)" : "Developed and shared"}</figcaption>
            </motion.figure>
          )}
        </AnimatePresence>
      </div>

      {/* The roll everyone shares */}
      <div>
        {unlocked ? (
          photos.length ? (
            <ul className="columns-2 gap-4 sm:columns-3">
              {photos.map((p, i) => (
                <motion.li
                  key={p.id}
                  className="mb-4 break-inside-avoid bg-white p-2 pb-6 shadow-[0_14px_28px_-14px_rgba(0,0,0,.45)]"
                  style={{ rotate: `${((i * 37) % 7) - 3}deg` }}
                  initial={{ opacity: 0, y: 40, scale: 0.9 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ type: "spring", stiffness: 120, damping: 15, delay: (i % 6) * 0.05 }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={publicUrl(p.path)} alt={p.name ? `Photo by ${p.name}` : "Guest photo"} loading="lazy" className="w-full" />
                  {p.name && <p className="mt-1.5 text-center font-wed-display text-base italic text-black/60">by {p.name}</p>}
                </motion.li>
              ))}
            </ul>
          ) : (
            <p className="font-wed-display text-2xl italic text-[var(--wed-ink)]/70">No photos yet. Be the first to shoot one.</p>
          )
        ) : (
          <div className="relative overflow-hidden rounded-[28px] bg-[#1b0508] p-8 text-[var(--wed-cream)] sm:p-12">
            <div className="absolute inset-0 opacity-40" style={{ background: "radial-gradient(60% 50% at 50% 40%, rgba(200,30,30,.6), transparent 70%)" }} />
            <div className="relative">
              <p className="font-wed-caps text-xs tracking-[0.4em] text-[#ff8a6a]">DARKROOM</p>
              <p className="mt-3 font-wed-display text-5xl font-semibold italic">{total} {total === 1 ? "photo" : "photos"} developing</p>
              <p className="mt-3 max-w-md text-xl text-[var(--wed-cream)]/75">Like real film, nobody sees the roll until it&apos;s developed. The gallery unlocks {revealLabel}.</p>
              <div className="mt-8 grid grid-cols-4 gap-2 sm:grid-cols-6">
                {Array.from({ length: 12 }, (_, i) => (
                  <motion.div key={i} className="aspect-square rounded-sm bg-[#3a0d12]" animate={{ opacity: [0.3, 0.8, 0.3] }} transition={{ duration: 2.5, repeat: Infinity, delay: i * 0.2 }} />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
