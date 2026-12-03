"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { SavedPass } from "@/lib/wedding-guest";

const LIMIT = 60; // seconds

function pickType(kind: "audio" | "video") {
  const options = kind === "video" ? ["video/mp4", "video/webm;codecs=vp9,opus", "video/webm"] : ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"];
  return options.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)) ?? "";
}

/** A short audio or video toast, recorded in the browser and kept for the couple to replay. */
export function ToastRecorder({ wedding, pass, couple }: { wedding: string; pass: SavedPass; couple: string }) {
  const [kind, setKind] = useState<"audio" | "video">("video");
  const [state, setState] = useState<"idle" | "live" | "recording" | "review" | "sending" | "sent">("idle");
  const [seconds, setSeconds] = useState(0);
  const [clip, setClip] = useState<{ url: string; blob: Blob; type: string } | null>(null);
  const [error, setError] = useState("");
  const stream = useRef<MediaStream | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopStream = () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };
  useEffect(
    () => () => {
      stopStream();
      if (timer.current) clearInterval(timer.current);
    },
    []
  );

  async function start() {
    setError("");
    try {
      const s = await navigator.mediaDevices.getUserMedia(kind === "video" ? { video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 1280 } }, audio: true } : { audio: true });
      stream.current = s;
      setState("live");
      if (kind === "video" && video.current) {
        video.current.srcObject = s;
        video.current.muted = true;
        await video.current.play().catch(() => {});
      }
      const type = pickType(kind);
      const r = new MediaRecorder(s, type ? { mimeType: type } : undefined);
      const chunks: Blob[] = [];
      r.addEventListener("dataavailable", (e) => e.data.size && chunks.push(e.data));
      r.addEventListener("stop", () => {
        const base = (r.mimeType || type || (kind === "video" ? "video/webm" : "audio/webm")).split(";")[0];
        const blob = new Blob(chunks, { type: base });
        setClip({ url: URL.createObjectURL(blob), blob, type: base });
        stopStream();
        if (video.current) video.current.srcObject = null;
        setState("review");
      });
      rec.current = r;
      r.start(500);
      setSeconds(0);
      setState("recording");
      timer.current = setInterval(() => {
        setSeconds((n) => {
          if (n + 1 >= LIMIT) stop();
          return n + 1;
        });
      }, 1000);
    } catch {
      setError(kind === "video" ? "We couldn't reach your camera. Allow camera and microphone access, or record a voice toast instead." : "We couldn't reach your microphone. Allow microphone access and try again.");
      stopStream();
      setState("idle");
    }
  }

  function stop() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    if (rec.current?.state === "recording") rec.current.stop();
  }

  async function send() {
    if (!clip) return;
    setState("sending");
    setError("");
    const ext = clip.type.includes("mp4") ? "mp4" : clip.type.includes("ogg") ? "ogg" : "webm";
    const path = `${wedding}/${pass.code}/${crypto.randomUUID()}.${ext}`;
    const up = await supabase.storage.from("wedding-toasts").upload(path, clip.blob, { contentType: clip.type });
    if (up.error) {
      setError("Your toast didn't upload. Check your connection and try again.");
      return setState("review");
    }
    const { error: e } = await supabase.rpc("wedding_add_toast", { p_code: pass.code, p_path: path, p_kind: kind, p_seconds: Math.max(1, seconds) });
    if (e) {
      setError(e.message);
      return setState("review");
    }
    setState("sent");
  }

  const ring = 2 * Math.PI * 46;

  return (
    <div className="rounded-[28px] bg-[var(--wed-cream)] p-6 shadow-[0_30px_60px_-30px_rgba(52,6,15,.5)] sm:p-8">
      {state === "sent" ? (
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="py-6 text-center">
          <p className="wed-foil font-wed-display text-5xl font-semibold italic">Sent with love</p>
          <p className="mt-3 text-xl text-[var(--wed-ink)]/80">{couple} will play your toast after the wedding. Thank you, {pass.name.split(" ")[0]}.</p>
          <button type="button" onClick={() => { setClip(null); setState("idle"); }} className="mt-5 font-wed-sans text-sm text-[var(--wed-wine)] underline underline-offset-4">
            Record another
          </button>
        </motion.div>
      ) : (
        <>
          <div className="grid grid-cols-2 rounded-full border border-[var(--wed-wine)]/20 p-1 font-wed-sans text-sm">
            {(["video", "audio"] as const).map((k) => (
              <button key={k} type="button" disabled={state !== "idle"} onClick={() => setKind(k)} className={`relative h-10 rounded-full transition ${kind === k ? "text-[var(--wed-cream)]" : "text-[var(--wed-wine)]"}`}>
                {kind === k && <motion.span layoutId="toast-kind" className="wed-satin absolute inset-0 -z-0 rounded-full" />}
                <span className="relative">{k === "video" ? "Video toast" : "Voice toast"}</span>
              </button>
            ))}
          </div>

          <div className="relative mx-auto mt-6 flex aspect-[3/4] w-full max-w-[16rem] items-center justify-center overflow-hidden rounded-3xl bg-[var(--wed-deep)]">
            {kind === "video" && <video ref={video} playsInline className={`absolute inset-0 h-full w-full -scale-x-100 object-cover ${state === "live" || state === "recording" ? "" : "hidden"}`} />}
            {state === "review" && clip && (kind === "video" ? <video src={clip.url} controls playsInline className="absolute inset-0 h-full w-full object-cover" /> : <audio src={clip.url} controls className="relative z-10 w-[90%]" />)}
            {(state === "idle" || (kind === "audio" && state === "recording")) && (
              <div className="relative flex flex-col items-center text-[var(--wed-gold-light)]">
                <motion.span className="text-6xl" animate={state === "recording" ? { scale: [1, 1.15, 1] } : {}} transition={{ duration: 1, repeat: Infinity }}>
                  {kind === "video" ? "🎥" : "🎙️"}
                </motion.span>
                <p className="mt-3 px-6 text-center font-wed-display text-xl italic text-[var(--wed-cream)]/80">{state === "recording" ? "Speak from the heart…" : `Up to ${LIMIT} seconds`}</p>
              </div>
            )}
            <AnimatePresence>
              {state === "recording" && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-black/50 px-3 py-1 font-mono text-sm text-white">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" /> 0:{String(seconds).padStart(2, "0")}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="mt-6 flex items-center justify-center gap-4">
            {(state === "idle" || state === "recording" || state === "live") && (
              <button type="button" onClick={state === "recording" ? stop : start} disabled={state === "live"} className="relative h-24 w-24" aria-label={state === "recording" ? "Stop recording" : "Start recording"}>
                <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
                  <circle cx="50" cy="50" r="46" fill="none" stroke="var(--wed-gold)" strokeOpacity=".3" strokeWidth="4" />
                  <circle cx="50" cy="50" r="46" fill="none" stroke="var(--wed-wine)" strokeWidth="4" strokeDasharray={ring} strokeDashoffset={ring * (1 - seconds / LIMIT)} strokeLinecap="round" style={{ transition: "stroke-dashoffset 1s linear" }} />
                </svg>
                <motion.span className="absolute inset-3 flex items-center justify-center bg-[#c8213a]" animate={{ borderRadius: state === "recording" ? "18%" : "50%", scale: state === "recording" ? 0.6 : 1 }} />
              </button>
            )}
            {state === "review" && (
              <>
                <button type="button" onClick={() => { setClip(null); setState("idle"); }} className="h-12 rounded-full border border-[var(--wed-wine)]/40 px-5 font-wed-sans text-[var(--wed-wine)]">
                  Record again
                </button>
                <button type="button" onClick={send} className="h-12 rounded-full bg-[var(--wed-wine)] px-6 font-wed-sans font-medium text-[var(--wed-cream)]">
                  Send to the couple
                </button>
              </>
            )}
            {state === "sending" && <p className="font-wed-sans text-[var(--wed-wine)]">Sending your toast…</p>}
          </div>
          {error && <p className="mt-3 text-center font-wed-sans text-sm text-[#a3223f]">{error}</p>}
          <p className="mt-4 text-center font-wed-sans text-xs text-[var(--wed-ink)]/55">Only {couple} (and the church team) can see your toast.</p>
        </>
      )}
    </div>
  );
}
