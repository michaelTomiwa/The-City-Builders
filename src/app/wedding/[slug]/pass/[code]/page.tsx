import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import { absolute } from "@/lib/seo";
import { loadPass, passDate } from "@/lib/wedding-pass";
import { PassCard } from "@/components/wedding/pass-card";
import { Petals } from "@/components/wedding/motion";
import { checkIn, setTable } from "./actions";
import { hostKey, hostOk } from "@/lib/wedding-host";
import { hostCheckIn, hostSetTable } from "../../guests/actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/wedding/[slug]/pass/[code]">): Promise<Metadata> {
  const { slug, code } = await params;
  const found = await loadPass(slug, code);
  return {
    title: { absolute: found ? `${found.pass.name}'s pass · ${found.w.hashtag}` : "Guest pass" },
    robots: { index: false, follow: false },
  };
}

async function isUsher() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return Boolean(profile && profile.role !== "member");
}

const at = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" });

export default async function PassPage({ params }: PageProps<"/wedding/[slug]/pass/[code]">) {
  const { slug, code } = await params;
  const found = await loadPass(slug, code);
  if (!found) notFound();
  const { w, pass } = found;
  const CODE = code.toUpperCase();
  const host = await hostOk(w.slug, await hostKey(w.slug));
  const usher = host || (await isUsher());
  const checkInAction = host ? hostCheckIn : checkIn;
  const tableAction = host ? hostSetTable : setTable;
  const url = absolute(`/wedding/${w.slug}/pass/${CODE}`);

  return (
    <main className="wed-velvet relative isolate flex min-h-[100svh] flex-col items-center overflow-hidden px-5 py-10">
      <Petals count={12} sparkles={10} className="absolute inset-0 -z-10" />
      <Link href={`/wedding/${w.slug}`} className="relative z-[1] font-wed-caps text-xs tracking-[0.35em] text-[var(--wed-gold)] hover:text-[var(--wed-gold-light)]">
        {w.hashtag.toUpperCase()}
      </Link>

      {usher && (
        <section className={`relative z-[1] mt-6 w-full max-w-md rounded-2xl p-5 font-wed-sans text-base ${pass.checked_in_at ? "bg-[#7a1a1a] text-white" : "bg-[#1f5130] text-white"}`}>
          {pass.checked_in_at ? (
            <>
              <p className="text-xl font-medium">✕ Already used at {at(pass.checked_in_at)}</p>
              <p className="mt-1 text-white/80">This pass has been scanned in before. Check the name and party size with the guest.</p>
            </>
          ) : (
            <>
              <p className="text-xl font-medium">✓ Valid pass · {pass.name} · admits {pass.guests}</p>
              <form action={checkInAction} className="mt-3">
                <input type="hidden" name="code" value={CODE} />
                <input type="hidden" name="slug" value={w.slug} />
                <button className="h-12 w-full rounded-full bg-white text-lg font-medium text-[#1f5130]">Check in {pass.name.split(" ")[0]}</button>
              </form>
            </>
          )}
          <form action={tableAction} className="mt-4 flex gap-2">
            <input type="hidden" name="code" value={CODE} />
            <input type="hidden" name="slug" value={w.slug} />
            <input name="table" defaultValue={pass.table_no ?? ""} placeholder="Table" maxLength={20} className="h-10 min-w-0 flex-1 rounded-full border-0 bg-white/15 px-4 text-white placeholder:text-white/60" />
            <button className="h-10 rounded-full bg-white/20 px-4">Save table</button>
          </form>
          {pass.checked_in_at && (
            <form action={checkInAction} className="mt-3">
              <input type="hidden" name="code" value={CODE} />
              <input type="hidden" name="slug" value={w.slug} />
              <input type="hidden" name="undo" value="1" />
              <button className="text-sm text-white/80 underline underline-offset-4">Undo check-in</button>
            </form>
          )}
          {host && (
            <Link href={`/wedding/${w.slug}/guests`} className="mt-4 block text-sm text-white/80 underline underline-offset-4">
              Back to the guest list
            </Link>
          )}
        </section>
      )}

      <div className="relative z-[1] mt-8 w-full max-w-md">
        <PassCard
          notch="#3d1131"
          p={{
            name: pass.name,
            guests: pass.guests,
            events: w.events.filter((e) => pass.events.includes(e.id)).map((e) => e.name),
            table: pass.table_no,
            code: CODE,
            url,
            couple: `${w.bride} & ${w.groom}`,
            date: passDate(w),
            hashtag: w.hashtag,
          }}
        />
      </div>

      <div className="relative z-[1] mt-8 flex w-full max-w-md flex-col gap-3 font-wed-sans">
        <a href={`/wedding/${w.slug}/pass/${CODE}/card.png`} download={`pass-${CODE}.png`} className="inline-flex h-12 items-center justify-center rounded-full bg-gradient-to-b from-[var(--wed-gold-light)] to-[var(--wed-gold)] px-6 font-medium text-[var(--wed-deep)] transition hover:-translate-y-0.5">
          Save pass to photos
        </a>
        <p className="text-center text-sm leading-relaxed text-[var(--wed-blush)]/70">
          Keep this page or the saved picture handy. At the door, the ushers scan the QR. Tip: on your phone, use &ldquo;Add to Home Screen&rdquo; to keep the pass one tap away.
        </p>
        <Link href={`/wedding/${w.slug}`} className="text-center text-[var(--wed-gold-light)] underline decoration-[var(--wed-gold)] underline-offset-4">
          Back to the wedding page
        </Link>
      </div>
    </main>
  );
}
