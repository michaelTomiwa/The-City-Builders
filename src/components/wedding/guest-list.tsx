"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { GuestRow } from "@/lib/wedding-host";
import {
  hostCancel,
  hostCheckIn,
  hostSetTable,
} from "@/app/wedding/[slug]/guests/actions";

const at = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Africa/Lagos",
  });
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "Africa/Lagos",
  });

type Filter = "coming" | "waiting" | "in" | "declined" | "all";

function csv(rows: GuestRow[], events: { id: string; name: string }[]) {
  const name = (id: string) => events.find((e) => e.id === id)?.name ?? id;
  const q = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const head = [
    "Name",
    "Phone",
    "Coming",
    "Party size",
    "Events",
    "Table",
    "Pass code",
    "Checked in",
    "Note",
    "Registered",
  ];
  const body = rows.map((g) => [
    g.name,
    g.phone,
    g.attending ? "Yes" : "No",
    g.guests,
    g.events.map(name).join("; "),
    g.table_no,
    g.code,
    g.checked_in_at
      ? new Date(g.checked_in_at).toLocaleString("en-GB", {
          timeZone: "Africa/Lagos",
        })
      : "",
    g.note,
    new Date(g.created_at).toLocaleString("en-GB", {
      timeZone: "Africa/Lagos",
    }),
  ]);
  return [head, ...body].map((r) => r.map(q).join(",")).join("\r\n");
}

/** The couple's and ushers' list: search, check in, tables, cancel, and a spreadsheet download. */
export function GuestList({
  slug,
  rows,
  events,
}: {
  slug: string;
  rows: GuestRow[];
  events: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("coming");
  const [code, setCode] = useState("");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((g) => {
      if (filter === "coming" && !g.attending) return false;
      if (filter === "waiting" && (!g.attending || g.checked_in_at))
        return false;
      if (filter === "in" && !g.checked_in_at) return false;
      if (filter === "declined" && g.attending) return false;
      return (
        !q ||
        g.name.toLowerCase().includes(q) ||
        (g.phone ?? "").replace(/\s/g, "").includes(q.replace(/\s/g, "")) ||
        (g.code ?? "").toLowerCase() === q
      );
    });
  }, [rows, query, filter]);

  function download() {
    const blob = new Blob(["\ufeff" + csv(rows, events)], {
      type: "text/csv;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `guest-list-${slug}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const tabs: [Filter, string][] = [
    ["coming", "Coming"],
    ["waiting", "Not yet in"],
    ["in", "Checked in"],
    ["declined", "Declined"],
    ["all", "All"],
  ];

  return (
    <div className="mt-8">
      {/* At the door */}
      <div className="rounded-2xl border border-[var(--wed-gold)]/40 bg-[var(--wed-deep)]/40 p-4 font-wed-sans text-[var(--wed-blush)] sm:p-5">
        <p className="font-wed-caps text-[11px] tracking-[0.3em] text-[var(--wed-gold)]">
          AT THE DOOR
        </p>
        <p className="mt-1 text-sm text-[var(--wed-blush)]/75">
          Scan the guest&apos;s QR with this phone&apos;s camera. It opens their
          pass with a big green or red check. No pass? Search their name below,
          or type the code under their QR.
        </p>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const c = code.trim().toUpperCase();
            if (/^[A-Z0-9]{8}$/.test(c))
              router.push(`/wedding/${slug}/pass/${c}`);
          }}
        >
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Pass code, e.g. K7QM2XRA"
            maxLength={8}
            autoCapitalize="characters"
            className="h-11 min-w-0 flex-1 rounded-full border border-[var(--wed-gold)]/40 bg-white/10 px-4 uppercase tracking-[0.15em] text-[var(--wed-cream)] placeholder:normal-case placeholder:tracking-normal placeholder:text-[var(--wed-blush)]/40 focus:outline-none"
          />
          <button className="h-11 rounded-full bg-gradient-to-b from-[var(--wed-gold-light)] to-[var(--wed-gold)] px-5 font-medium text-[var(--wed-deep)]">
            Open pass
          </button>
        </form>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 font-wed-sans">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name or phone"
          className="h-11 min-w-0 flex-1 basis-56 rounded-full border border-[var(--wed-gold)]/40 bg-white/10 px-4 text-[var(--wed-cream)] placeholder:text-[var(--wed-blush)]/40 focus:outline-none"
        />
        <button
          onClick={download}
          className="h-11 rounded-full border border-[var(--wed-gold)]/60 px-5 text-[var(--wed-gold-light)] hover:bg-[var(--wed-gold)]/10"
        >
          Download spreadsheet
        </button>
      </div>
      <div
        className="mt-3 flex flex-wrap gap-2 font-wed-sans text-sm"
        role="tablist"
      >
        {tabs.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={filter === id}
            onClick={() => setFilter(id)}
            className={`h-9 rounded-full px-4 transition ${filter === id ? "bg-[var(--wed-gold)] text-[var(--wed-deep)]" : "border border-[var(--wed-gold)]/40 text-[var(--wed-blush)]/80"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <ul className="mt-5 space-y-3">
        {shown.map((g) => (
          <li
            key={g.code ?? g.created_at}
            className={`rounded-2xl bg-[var(--wed-cream)] p-4 font-wed-sans text-[var(--wed-ink)] shadow-[0_20px_40px_-25px_rgba(0,0,0,.7)] sm:p-5 ${g.checked_in_at ? "ring-2 ring-[var(--wed-sage)]" : ""}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="break-words font-wed-display text-2xl font-semibold leading-tight text-[var(--wed-plum)]">
                  {g.name}
                </p>
                <p className="mt-0.5 text-sm text-[var(--wed-ink)]/70">
                  {g.phone ? (
                    <a
                      href={`tel:${g.phone}`}
                      className="underline decoration-[var(--wed-gold)] underline-offset-2"
                    >
                      {g.phone}
                    </a>
                  ) : (
                    "No phone"
                  )}
                  {" · "}
                  {g.code ?? "no pass"}
                  {" · "}registered {day(g.created_at)}
                </p>
              </div>
              <div className="text-right">
                {g.attending ? (
                  <p className="font-wed-display text-3xl font-semibold leading-none lining-nums text-[var(--wed-plum)]">
                    {g.guests}
                    <span className="ml-1 font-wed-sans text-xs font-normal text-[var(--wed-ink)]/60">
                      {g.guests === 1 ? "person" : "people"}
                    </span>
                  </p>
                ) : (
                  <p className="rounded-full bg-[var(--wed-ink)]/10 px-3 py-1 text-sm">
                    Declined
                  </p>
                )}
                {g.checked_in_at && (
                  <p className="mt-1 text-sm font-medium text-[#4c5634]">
                    In at {at(g.checked_in_at)}
                  </p>
                )}
              </div>
            </div>
            {g.attending && g.events.length > 0 && (
              <p className="mt-2 text-sm text-[var(--wed-ink)]/75">
                {g.events
                  .map((id) => events.find((e) => e.id === id)?.name ?? id)
                  .join(" · ")}
              </p>
            )}
            {g.note && (
              <p className="mt-2 rounded-xl bg-[var(--wed-blush)] px-3 py-2 text-sm italic">
                “{g.note}”
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {g.code && g.attending && (
                <form action={hostCheckIn}>
                  <input type="hidden" name="slug" value={slug} />
                  <input type="hidden" name="code" value={g.code ?? ""} />
                  {g.checked_in_at && (
                    <input type="hidden" name="undo" value="1" />
                  )}
                  <button
                    className={`h-10 rounded-full px-5 text-sm font-medium ${g.checked_in_at ? "border border-[var(--wed-ink)]/25 text-[var(--wed-ink)]/70" : "bg-[var(--wed-plum)] text-[var(--wed-cream)]"}`}
                  >
                    {g.checked_in_at ? "Undo check-in" : "Check in"}
                  </button>
                </form>
              )}
              {g.code && g.attending && (
                <form action={hostSetTable} className="flex gap-1.5">
                  <input type="hidden" name="slug" value={slug} />
                  <input type="hidden" name="code" value={g.code ?? ""} />
                  <input
                    name="table"
                    defaultValue={g.table_no ?? ""}
                    placeholder="Table"
                    maxLength={20}
                    className="h-10 w-24 rounded-full border border-[var(--wed-ink)]/20 bg-white px-3 text-sm"
                  />
                  <button className="h-10 rounded-full border border-[var(--wed-ink)]/20 px-3 text-sm">
                    Save
                  </button>
                </form>
              )}
              {g.code && (
                <form
                  action={hostCancel}
                  onSubmit={(e) => {
                    if (
                      !confirm(
                        `Cancel ${g.name}'s registration? Their pass stops working${g.attending ? ` and ${g.guests} seat${g.guests === 1 ? "" : "s"} free up` : ""}.`,
                      )
                    )
                      e.preventDefault();
                  }}
                  className="ml-auto"
                >
                  <input type="hidden" name="slug" value={slug} />
                  <input type="hidden" name="code" value={g.code ?? ""} />
                  <button className="h-10 px-2 text-sm text-[#8a2b2b] underline underline-offset-4">
                    Cancel registration
                  </button>
                </form>
              )}
            </div>
          </li>
        ))}
        {shown.length === 0 && (
          <li className="rounded-2xl border border-dashed border-[var(--wed-gold)]/40 p-8 text-center font-wed-sans text-[var(--wed-blush)]/70">
            {rows.length ? "No one matches." : "No one has registered yet."}
          </li>
        )}
      </ul>
    </div>
  );
}
