import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getWedding } from "@/lib/wedding";
import { hostList, seatsFor } from "@/lib/wedding-host";
import { Crown } from "@/components/wedding/motion";
import { GuestList } from "@/components/wedding/guest-list";
import { hostLeave } from "./actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/wedding/[slug]/guests">): Promise<Metadata> {
  const w = getWedding((await params).slug);
  return { title: { absolute: w ? `Guest list · ${w.bride} & ${w.groom}` : "Guest list" }, robots: { index: false, follow: false } };
}

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-2xl border border-[var(--wed-gold)]/40 bg-[var(--wed-deep)]/40 px-4 py-4 text-center">
      <p className="font-wed-caps text-[10px] tracking-[0.3em] text-[var(--wed-gold)]">{label}</p>
      <p className="mt-1 font-wed-display text-4xl font-semibold leading-none text-[var(--wed-cream)] lining-nums tabular-nums">{value}</p>
      {sub && <p className="mt-1 font-wed-sans text-xs text-[var(--wed-blush)]/60">{sub}</p>}
    </div>
  );
}

export default async function GuestsPage({ params, searchParams }: PageProps<"/wedding/[slug]/guests">) {
  const { slug } = await params;
  const w = getWedding(slug);
  if (!w) notFound();
  const [list, seats] = await Promise.all([hostList(w.slug), seatsFor(w.slug)]);
  const badLink = (await searchParams).link === "invalid";

  const header = (
    <div className="text-center">
      <Crown className="mx-auto h-6 w-12 text-[var(--wed-gold)]" />
      <p className="mt-3 font-wed-caps text-[11px] tracking-[0.4em] text-[var(--wed-gold)]">PRIVATE · FOR THE COUPLE &amp; USHERS</p>
      <h1 className="wed-foil mt-1 inline-block px-3 font-wed-script text-[clamp(3rem,10vw,5rem)] leading-[1.2]">The guest list</h1>
      <p className="font-wed-display text-2xl italic text-[var(--wed-blush)]/80">
        {w.bride} &amp; {w.groom}
      </p>
    </div>
  );

  if (!list) {
    return (
      <main className="wed-velvet relative isolate flex min-h-[100svh] flex-col items-center justify-center px-5 py-16">
        <div className="relative z-[1] w-full max-w-md">
          {header}
          <div className="wed-frame mt-10 bg-[var(--wed-cream)] px-8 py-10 text-center text-[var(--wed-ink)]">
            <p className="text-xl leading-relaxed">
              {badLink ? "That host link isn't valid any more. Ask the church for the current one." : "This list is private. Open the host link the church sent you on this phone, and it stays unlocked here."}
            </p>
          </div>
          <p className="mt-8 text-center">
            <Link href={`/wedding/${w.slug}`} className="font-wed-sans text-sm text-[var(--wed-gold-light)] underline underline-offset-4">
              Back to the wedding page
            </Link>
          </p>
        </div>
      </main>
    );
  }

  const yes = list.filter((g) => g.attending);
  const heads = yes.reduce((n, g) => n + g.guests, 0);
  const inParties = yes.filter((g) => g.checked_in_at);
  const inHeads = inParties.reduce((n, g) => n + g.guests, 0);
  const declined = list.length - yes.length;

  return (
    <main className="wed-velvet relative isolate min-h-[100svh] px-4 py-12 sm:px-6">
      <div className="relative z-[1] mx-auto max-w-5xl">
        {header}
        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="SEATS TAKEN" value={seats ? `${heads}/${seats.seats}` : heads} sub={seats ? `${seats.left} left` : undefined} />
          <Stat label="PARTIES" value={yes.length} sub="registered" />
          <Stat label="CHECKED IN" value={inHeads} sub={`${inParties.length} of ${yes.length} passes`} />
          <Stat label="DECLINED" value={declined} />
        </div>
        <GuestList slug={w.slug} rows={list} events={w.events.map(({ id, short }) => ({ id, name: short }))} />
        <form action={hostLeave} className="mt-12 text-center">
          <input type="hidden" name="slug" value={w.slug} />
          <button className="font-wed-sans text-sm text-[var(--wed-blush)]/60 underline underline-offset-4 hover:text-[var(--wed-blush)]">Lock the list on this phone</button>
        </form>
      </div>
    </main>
  );
}
