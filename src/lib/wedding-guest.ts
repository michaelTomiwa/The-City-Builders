"use client";

import { useEffect, useState } from "react";

/** This phone's pass for a wedding, remembered after the guest replies yes. */
export type SavedPass = { code: string; name: string };

const key = (slug: string) => `wedding:${slug}:pass`;

export function readPass(slug: string): SavedPass | null {
  try {
    const raw = localStorage.getItem(key(slug));
    return raw ? (JSON.parse(raw) as SavedPass) : null;
  } catch {
    return null;
  }
}

export function savePass(slug: string, pass: SavedPass) {
  try {
    localStorage.setItem(key(slug), JSON.stringify(pass));
  } catch {}
  window.dispatchEvent(new CustomEvent("wedding-pass", { detail: pass }));
}

/** A random id for this phone (the disposable camera counts shots per phone). */
export function deviceId() {
  try {
    let id = localStorage.getItem("wedding:device");
    if (!id) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 20);
      localStorage.setItem("wedding:device", id);
    }
    return id;
  } catch {
    return Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 20);
  }
}


/** The pass saved on this phone, kept in sync when the guest replies (or types a code in). */
export function usePass(slug: string) {
  const [pass, setPass] = useState<SavedPass | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setPass(readPass(slug)), 0);
    const on = (e: Event) => setPass((e as CustomEvent<SavedPass>).detail);
    window.addEventListener("wedding-pass", on);
    return () => {
      clearTimeout(t);
      window.removeEventListener("wedding-pass", on);
    };
  }, [slug]);
  return pass;
}
