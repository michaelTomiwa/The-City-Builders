"use client";

import { PassGate } from "./pass-gate";
import { SongQueue } from "./song-queue";
import { ToastRecorder } from "./toast-recorder";

/* The pass-holders-only corners of the reception, wrapped for use from the server page. */

export function SongRequests({ wedding, perGuest }: { wedding: string; perGuest: number }) {
  return (
    <PassGate wedding={wedding} what="Song requests are for confirmed guests.">
      {(pass) => <SongQueue wedding={wedding} pass={pass} perGuest={perGuest} />}
    </PassGate>
  );
}

export function Toasts({ wedding, couple }: { wedding: string; couple: string }) {
  return (
    <PassGate wedding={wedding} what="Toasts are for confirmed guests.">
      {(pass) => <ToastRecorder wedding={wedding} pass={pass} couple={couple} />}
    </PassGate>
  );
}
