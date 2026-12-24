import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { seatsFor } from "@/lib/wedding-host";
import { eventLabel, getWedding, googleCalendarLink, lagosIso, rideLinks, weddingSlugs } from "@/lib/wedding";
import { absolute } from "@/lib/seo";
import { Countdown } from "@/components/wedding/countdown";
import { RsvpForm } from "@/components/wedding/rsvp-form";
import { Wishes, type Wish } from "@/components/wedding/wishes";
import { CopyText } from "@/components/wedding/copy-text";
import { Itinerary, type Stop } from "@/components/wedding/itinerary";
import { Lookbook } from "@/components/wedding/lookbook";
import { StoryScroll } from "@/components/wedding/story-scroll";
import { PovCamera } from "@/components/wedding/pov-camera";
import { SongRequests, Toasts } from "@/components/wedding/party";
import { Ampersand, Crown, Curtain, Divider, Enter, Petals, Ribbon, Rise, ScrollThread, Title } from "@/components/wedding/motion";
import { Bouquet, Candles, Embers, Filigree } from "@/components/wedding/candlelight";

export const revalidate = 60;

export function generateStaticParams() {
  return weddingSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/wedding/[slug]">): Promise<Metadata> {
  const w = getWedding((await params).slug);
  if (!w) return {};
  const main = w.events.find((e) => e.id === w.mainEvent) ?? w.events[0];
  const d = eventLabel(main);
  const title = `${w.bride} & ${w.groom}`;
  const description = `${d.weekday} ${d.day} ${d.month} ${d.year}, ${w.city}. Celebrate with us, and get your guest pass. ${w.hashtag}`;
  return {
    title: { absolute: `${title} · ${w.hashtag}` },
    description,
    // A family occasion: shareable by link, kept out of search results.
    robots: { index: false, follow: false },
    openGraph: { title, description, type: "website" },
  };
}

const h2 = "font-wed-script text-[clamp(3.2rem,10vw,6.4rem)] font-normal leading-[1.15]";
const kicker = "font-wed-caps text-xs tracking-[0.4em] text-[var(--wed-bronze)] sm:text-sm";
const kickerLight = "font-wed-caps text-xs tracking-[0.4em] text-[var(--wed-gold)] sm:text-sm";
const longDate = (iso: string) => new Date(iso).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" });

function Heading({ kick, title, children, light = false }: { kick: string; title: string; children?: React.ReactNode; light?: boolean }) {
  return (
    <div className="text-center">
      <Rise>
        <p className={light ? kickerLight : kicker}>{kick}</p>
      </Rise>
      <Title className={`mt-1 inline-block ${h2} ${light ? "wed-foil" : "wed-foil-deep"}`}>{title}</Title>
      <Divider className="mt-5" light={light} />
      {children && (
        <Rise>
          <div className={`mx-auto mt-5 max-w-xl text-xl leading-relaxed ${light ? "text-[var(--wed-blush)]/80" : "text-[var(--wed-ink)]/80"}`}>{children}</div>
        </Rise>
      )}
    </div>
  );
}

export default async function WeddingPage({ params }: PageProps<"/wedding/[slug]">) {
  const { slug } = await params;
  const w = getWedding(slug);
  if (!w) notFound();

  const { data } = await supabase.from("wedding_wishes").select("id, name, message, created_at").eq("wedding", w.slug).order("created_at", { ascending: false }).limit(60);
  const wishes = (data ?? []) as Wish[];
  const seats = await seatsFor(w.slug);

  const main = w.events.find((e) => e.id === w.mainEvent) ?? w.events[0];
  const mainDate = eventLabel(main);
  const rsvpBy = eventLabel({ ...main, date: w.rsvpBy });
  const couple = `${w.bride} and ${w.groom}`;
  const passDate = `${mainDate.weekday} ${mainDate.day} ${mainDate.month} ${mainDate.year}`;
  const share = `You're invited! ${w.bride} & ${w.groom} are getting married on ${mainDate.weekday} ${mainDate.day} ${mainDate.month} in ${w.city}. Details, RSVP and your guest pass: ${absolute(`/wedding/${w.slug}`)} ${w.hashtag}`;
  const hasBank = Boolean(w.gifts.accountNumber);
  const ribbon = [`${w.bride} & ${w.groom}`, w.hashtag, `${mainDate.day} ${mainDate.month} ${mainDate.year}`, w.city];
  const stops: Stop[] = w.events.map((e) => {
    const d = eventLabel(e);
    return {
      id: e.id,
      short: e.short,
      name: e.name,
      weekday: d.weekday,
      day: d.day,
      month: d.month,
      time: d.time,
      venue: e.venue,
      address: e.address,
      dress: e.dress,
      note: e.note,
      start: Date.parse(lagosIso(e.date, e.start)),
      end: Date.parse(lagosIso(e.date, e.end)),
      links: { ...rideLinks(e), calendar: googleCalendarLink(w, e) },
    };
  });
  const orderBy = w.asoebi.orderBy ? eventLabel({ ...main, date: w.asoebi.orderBy }) : null;
  const camStamp = `'${mainDate.year.slice(2)} ${main.date.slice(5, 7)} ${main.date.slice(8, 10)}`;

  // The hero waits for the curtain to part.
  const T = 2.6;

  return (
    <>
      <Curtain monogram={w.monogram} />
      <ScrollThread />

      {/* Hero: deep plum by candlelight, gold frame, ivory and burgundy roses */}
      <header className="wed-velvet relative isolate flex min-h-[100svh] flex-col overflow-hidden text-[var(--wed-blush)]">
        <Embers />
        <Petals count={14} sparkles={22} className="absolute inset-0 -z-[1]" />
        <div className="pointer-events-none absolute inset-0 z-[1]" aria-hidden="true">
          <Bouquet id="hero-l" delay={T - 0.3} className="absolute -left-10 -top-10 w-[58vw] max-w-[420px] drop-shadow-[0_20px_30px_rgba(0,0,0,.45)] sm:-left-6 sm:-top-6 sm:w-[34vw]" />
          <Bouquet id="hero-r" delay={T - 0.1} flip className="absolute -right-10 -top-10 w-[58vw] max-w-[420px] drop-shadow-[0_20px_30px_rgba(0,0,0,.45)] sm:-right-6 sm:-top-6 sm:w-[34vw]" />
        </div>
        <div className="pointer-events-none absolute inset-3 z-[1] border border-[var(--wed-gold)]/70 sm:inset-5" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-[18px] z-[1] border border-[var(--wed-gold)]/35 sm:inset-[30px]" aria-hidden="true" />
        {(["left-2 bottom-2 -rotate-90", "right-2 bottom-2 rotate-180"] as const).map((pos) => (
          <Filigree key={pos} className={`pointer-events-none absolute z-[1] h-16 w-16 text-[var(--wed-gold)] sm:h-24 sm:w-24 ${pos}`} />
        ))}

        <div className="relative z-[2] mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-end px-6 pb-10 pt-[30svh] text-center sm:justify-center sm:pt-24">
          <Enter delay={T}>
            <Crown className="mx-auto h-7 w-14 text-[var(--wed-gold)] drop-shadow-[0_0_12px_rgba(255,210,130,.6)]" />
            <p className="mt-4 font-wed-caps text-[11px] tracking-[0.45em] text-[var(--wed-gold-light)]/85 sm:text-sm">TOGETHER WITH THEIR FAMILIES</p>
          </Enter>
          <h1 className="mt-3 font-wed-script font-normal leading-[1.05]">
            <Enter delay={T + 0.15}>
              <span className="wed-foil block px-[0.2em] text-[clamp(4.2rem,17vw,10.5rem)] drop-shadow-[0_4px_18px_rgba(0,0,0,.35)]">{w.bride}</span>
            </Enter>
            <Ampersand delay={T + 0.7} innerClassName="font-wed-display italic text-[var(--wed-gold-light)]/90 px-2" className="relative -my-[0.25em] block text-[clamp(2.6rem,9vw,5rem)] leading-none" />
            <Enter delay={T + 0.9}>
              <span className="wed-foil block px-[0.2em] text-[clamp(4.2rem,17vw,10.5rem)] drop-shadow-[0_4px_18px_rgba(0,0,0,.35)]">{w.groom}</span>
            </Enter>
          </h1>
          <Enter delay={T + 1.4} className="mt-4">
            <p className="font-wed-caps text-[11px] tracking-[0.45em] text-[var(--wed-gold)] sm:text-sm">CLASSIC • ELEGANT • TIMELESS</p>
            <Divider className="mt-5" light />
            <p className="mt-5 font-wed-display text-3xl italic text-[var(--wed-blush)] sm:text-4xl">
              {mainDate.weekday}, {mainDate.day} {mainDate.month} {mainDate.year}
            </p>
            <p className="mt-2 font-wed-caps text-xs tracking-[0.4em] text-[var(--wed-blush)]/70 sm:text-sm">{w.city.toUpperCase()}, NIGERIA</p>
          </Enter>
          <Enter delay={T + 1.8} className="mt-8 w-full max-w-lg">
            <div className="wed-satin wed-sheen relative rounded-full border-2 border-[var(--wed-gold)] px-6 py-4 shadow-[0_0_40px_-10px_rgba(255,200,120,.45)] sm:px-10">
              <div className="flex justify-center">
                <Countdown target={lagosIso(main.date, main.start)} doneText={`Mr & Mrs ${w.groomFull.split(" ")[0]}`} />
              </div>
            </div>
          </Enter>
          <Enter delay={T + 2.1} className="mt-8 flex flex-wrap justify-center gap-3 font-wed-sans">
            <a href="#rsvp" className="inline-flex h-12 items-center rounded-full bg-gradient-to-b from-[var(--wed-gold-light)] to-[var(--wed-gold)] px-7 font-medium text-[var(--wed-deep)] shadow-[0_10px_30px_-8px_rgba(255,200,120,.55)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_40px_-6px_rgba(255,200,120,.7)]">
              Register &amp; get your pass
            </a>
            <a href="#celebrations" className="inline-flex h-12 items-center rounded-full border border-[var(--wed-gold)]/60 px-7 text-[var(--wed-gold-light)] transition hover:border-[var(--wed-gold)] hover:bg-[var(--wed-gold)]/10">
              See the day
            </a>
          </Enter>
          <Enter delay={T + 2.3} className="mt-6 w-full">
            <Candles className="mx-auto h-24 w-64 sm:h-28 sm:w-80" />
          </Enter>
        </div>
      </header>

      <Ribbon items={ribbon} className="wed-satin border-y border-[var(--wed-gold)] py-3.5 font-wed-display text-2xl italic text-[var(--wed-gold-light)] sm:text-3xl" />

      {/* Welcome, written like the card */}
      <section className="wed-velvet relative isolate overflow-hidden px-5 py-24 sm:py-32">
        <Embers count={14} />
        <Rise className="wed-frame wed-sheen relative z-[1] mx-auto max-w-3xl bg-[var(--wed-cream)] px-7 py-16 text-center shadow-[0_0_80px_-20px_rgba(255,200,120,.35),0_40px_80px_-30px_rgba(0,0,0,.6)] sm:px-16">
          <Bouquet id="welcome" className="pointer-events-none absolute -left-12 -top-12 w-40 sm:w-52" />
          <Bouquet id="welcome-r" flip className="pointer-events-none absolute -bottom-12 -right-12 w-40 rotate-180 sm:w-52" />
          <p className="font-wed-caps text-[11px] tracking-[0.4em] text-[var(--wed-bronze)] sm:text-xs">A PERFECT BLEND OF ROYALTY AND ELEGANCE</p>
          <p className="mt-5 font-wed-display text-2xl italic text-[var(--wed-ink)]/80">Our dear family &amp; friends,</p>
          <p className="mt-6 font-wed-display text-[clamp(2.2rem,6vw,3.6rem)] font-semibold italic leading-[1.05] text-[var(--wed-plum)]">“{w.verse.text}”</p>
          <p className="mt-3 font-wed-caps text-xs tracking-[0.35em] text-[var(--wed-bronze)]">{w.verse.ref.toUpperCase()}</p>
          <Divider className="mt-8" />
          <p className="mx-auto mt-8 max-w-xl text-2xl leading-[1.55]">{w.welcome}</p>
          <p className="mt-10 font-wed-display text-xl italic text-[var(--wed-ink)]/80">With love from,</p>
          <p className="wed-foil-deep mt-1 inline-block px-3 font-wed-script text-5xl leading-[1.3] sm:text-6xl">
            {w.brideCalled} &amp; {w.groom}
          </p>
        </Rise>
      </section>

      {/* The day: tabs, live status, directions and rides */}
      <section id="celebrations" className="wed-paper relative scroll-mt-4 px-5 py-24 sm:py-32">
        <div className="mx-auto max-w-4xl">
          <Heading kick="THE CELEBRATIONS" title="Where to be, and when">
            Tap a day. One tap gets you directions, an Uber or a Bolt to the door.
          </Heading>
          <Rise className="mt-12">
            <Itinerary stops={stops} />
          </Rise>
          <Rise className="mt-6 text-center font-wed-sans text-sm text-[var(--wed-ink)]/70">
            On an iPhone or using Outlook?{" "}
            <a href={`/wedding/${w.slug}/calendar.ics`} className="text-[var(--wed-wine)] underline decoration-[var(--wed-gold)] underline-offset-4">
              Save every date to your calendar
            </a>
          </Rise>
        </div>
      </section>

      {/* How we met */}
      <section className="wed-velvet relative isolate">
        <div className="relative z-[1] px-5 pt-24 sm:pt-32">
          <Heading light kick="OUR STORY" title="How we got here">
            Scroll slowly. Follow the pin.
          </Heading>
        </div>
        <div className="relative z-[1]">
          <StoryScroll chapters={w.story} groom={w.groom} bride={w.brideCalled} />
        </div>
      </section>

      {/* Aso-ebi */}
      <section className="relative bg-[var(--wed-cream)] px-5 py-24 sm:py-32">
        <div className="mx-auto max-w-6xl">
          <Heading kick="ASO-EBI & DRESS CODE" title="Dress the part">
            {w.asoebi.note}
          </Heading>
          <ul className="mx-auto mt-10 flex max-w-2xl flex-wrap justify-center gap-3 sm:gap-5" aria-label="Colours of the day">
            {w.colours.map((c, i) => (
              <Rise key={c.name} delay={i * 0.08} className="flex flex-col items-center">
                <span className="h-14 w-14 rounded-full border-4 border-[var(--wed-cream)] shadow-[0_8px_20px_-6px_rgba(42,11,34,.45)] ring-1 ring-[var(--wed-gold)] sm:h-20 sm:w-20" style={{ background: c.hex }} />
                <span className="mt-2 text-center font-wed-sans text-xs text-[var(--wed-ink)]/75 sm:text-sm">{c.name}</span>
              </Rise>
            ))}
          </ul>
          <Rise className="mt-14">
            <Lookbook fabrics={w.asoebi.fabrics} whatsapp={w.asoebi.whatsapp} paystack={w.asoebi.paystack} orderBy={orderBy ? `${orderBy.weekday} ${orderBy.day} ${orderBy.month}` : undefined} couple={`${w.bride} & ${w.groom}`} />
          </Rise>
        </div>
      </section>

      <Ribbon items={ribbon} reverse className="border-y border-[var(--wed-plum)] bg-gradient-to-r from-[var(--wed-gold)] via-[var(--wed-gold-light)] to-[var(--wed-gold)] py-3.5 font-wed-display text-2xl font-semibold italic text-[var(--wed-plum)] sm:text-3xl" />

      {/* RSVP and the pass */}
      <section id="rsvp" className="wed-velvet relative isolate scroll-mt-4 overflow-hidden text-[var(--wed-cream)]">
        <Embers count={16} />
        <Petals count={10} sparkles={14} className="absolute inset-0 -z-[1] opacity-70" />
        <div className="relative z-[1] mx-auto grid max-w-5xl gap-12 px-5 py-24 sm:py-32 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-20">
          <div>
            <Rise>
              <p className="font-wed-caps text-xs tracking-[0.4em] text-[var(--wed-gold-light)]">REGISTER</p>
            </Rise>
            <Title className="wed-foil mt-1 font-wed-script text-[clamp(3rem,9vw,5.2rem)] font-normal leading-[1.15]">Will you celebrate with us?</Title>
            <Rise>
              <p className="mt-5 text-xl leading-relaxed text-[var(--wed-cream)]/80">
                Please reply by {rsvpBy.weekday}, {rsvpBy.day} {rsvpBy.month}. Register your name and how many are coming, and you get a VIP pass with your own QR code.{seats ? ` There are ${seats.seats} seats in all, so register early.` : ""}
              </p>
              <p className="mt-4 font-wed-sans text-sm text-[var(--wed-gold-light)]/80">Entry to the reception is by pass only.</p>
            </Rise>
          </div>
          <Rise delay={0.15}>
            <RsvpForm wedding={w.slug} events={w.events.map(({ id, name }) => ({ id, name }))} couple={`${w.bride} & ${w.groom}`} date={passDate} hashtag={w.hashtag} seats={seats ? { seats: seats.seats, left: seats.left } : null} />
          </Rise>
        </div>
      </section>

      {/* Songs and toasts */}
      <section className="wed-paper px-5 py-24 sm:py-32">
        <div className="mx-auto max-w-6xl">
          <Heading kick="THE RECEPTION" title="Fill the dance floor">
            Add the songs you promise to dance to and vote up the bangers. The DJ plays the top of the list. Then record a toast the couple can replay on every anniversary.
          </Heading>
          <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
            <Rise>
              <h3 className="mb-5 font-wed-display text-3xl font-semibold italic text-[var(--wed-plum)]">The request line</h3>
              <SongRequests wedding={w.slug} perGuest={w.songsPerGuest} />
            </Rise>
            <Rise delay={0.12}>
              <h3 className="mb-5 font-wed-display text-3xl font-semibold italic text-[var(--wed-plum)]">Raise a toast</h3>
              <Toasts wedding={w.slug} couple={`${w.brideCalled} & ${w.groom}`} />
            </Rise>
          </div>
        </div>
      </section>

      {/* The disposable camera */}
      <section className="bg-[var(--wed-cream)] px-5 py-24 sm:py-32">
        <div className="mx-auto max-w-6xl">
          <Heading kick="POV CAMERA" title="Shoot the night">
            Your phone becomes a disposable camera: {w.camera.shots} shots, a film look, no app. Catch what the photographer misses.
          </Heading>
          <div className="mt-14">
            <PovCamera
              wedding={w.slug}
              shots={w.camera.shots}
              opens={w.camera.opens}
              reveal={w.camera.reveal}
              stamp={camStamp}
              opensLabel={`on ${longDate(w.camera.opens)}`}
              revealLabel={w.camera.reveal === "live" ? "now" : `at ${longDate(w.camera.reveal)}`}
            />
          </div>
        </div>
      </section>

      {/* Wishes */}
      <section className="wed-paper px-5 py-24 sm:py-32">
        <div className="mx-auto max-w-5xl">
          <Heading kick="PRAYERS & WISHES" title="Pray over them">
            Leave a prayer or a word for {couple}. They&apos;ll read every one.
          </Heading>
          <div className="mt-14">
            <Wishes wedding={w.slug} initial={wishes} />
          </div>
        </div>
      </section>

      {/* Gifts and questions */}
      <section className="bg-[var(--wed-cream)]">
        <div className="mx-auto grid max-w-5xl gap-14 px-5 py-20 sm:grid-cols-2 sm:py-28">
          <Rise>
            <p className={kicker}>GIFTS</p>
            <h2 className="wed-foil-deep mt-1 inline-block px-2 font-wed-script text-6xl font-normal leading-[1.25]">Bless the home</h2>
            <p className="mt-4 text-xl leading-relaxed text-[var(--wed-ink)]/85">{w.gifts.note}</p>
            {hasBank ? (
              <dl className="mt-6 space-y-1 text-xl">
                <div>
                  <dt className="sr-only">Bank</dt>
                  <dd>{w.gifts.bank}</dd>
                </div>
                <div>
                  <dt className="sr-only">Account name</dt>
                  <dd>{w.gifts.accountName}</dd>
                </div>
                <div className="flex flex-wrap items-baseline gap-4">
                  <dt className="sr-only">Account number</dt>
                  <dd className="font-wed-display text-4xl font-semibold tabular-nums text-[var(--wed-wine)]">{w.gifts.accountNumber}</dd>
                  <CopyText text={w.gifts.accountNumber} label="Copy number" />
                </div>
              </dl>
            ) : (
              <p className="mt-6 italic text-[var(--wed-ink)]/60">Account details will be shared here soon.</p>
            )}
          </Rise>
          <Rise delay={0.12}>
            <p className={kicker}>QUESTIONS</p>
            <h2 className="wed-foil-deep mt-1 inline-block px-2 font-wed-script text-6xl font-normal leading-[1.25]">Ask the family</h2>
            {w.contact.length ? (
              <ul className="mt-4 space-y-3 text-xl">
                {w.contact.map((c) => (
                  <li key={c.phone}>
                    {c.name}
                    <br />
                    <a href={`https://wa.me/${c.phone.replace(/\D/g, "")}`} className="text-[var(--wed-wine)] underline decoration-[var(--wed-gold)] underline-offset-4">
                      {c.phone} on WhatsApp
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-xl leading-relaxed text-[var(--wed-ink)]/85">Ask the families, or send your question with your reply above.</p>
            )}
          </Rise>
        </div>
      </section>

      <footer className="wed-velvet relative isolate overflow-hidden text-center text-[var(--wed-cream)]">
        <Embers count={20} />
        <Petals count={10} sparkles={20} className="absolute inset-0 -z-[1]" />
        <div className="relative z-[1] mx-auto max-w-4xl px-5 py-28">
          <Rise>
            <Crown className="mx-auto h-8 w-16 text-[var(--wed-gold)] drop-shadow-[0_0_12px_rgba(255,210,130,.6)]" />
          </Rise>
          <Title className="wed-foil mt-8 font-wed-display text-[clamp(1.9rem,7.4vw,4.4rem)] font-semibold italic leading-tight">{w.hashtag}</Title>
          <Rise>
            <p className="mt-3 font-wed-caps text-[11px] tracking-[0.45em] text-[var(--wed-gold)] sm:text-xs">CLASSIC • ELEGANT • TIMELESS</p>
          </Rise>
          <Rise>
            <Candles className="mx-auto mt-6 h-20 w-56" />
          </Rise>
          <Rise>
            <p className="mt-6 text-xl text-[var(--wed-cream)]/80">Use it on every photo, so the couple can find them all.</p>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(share)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-10 inline-flex h-14 items-center rounded-full border border-[var(--wed-gold)] bg-[var(--wed-cream)] px-8 font-wed-sans text-lg font-medium text-[var(--wed-wine)] transition-all duration-300 hover:-translate-y-1 hover:bg-[var(--wed-gold-light)] hover:shadow-[0_12px_40px_rgba(243,220,160,.45)]"
            >
              Send the invitation on WhatsApp
            </a>
            <p className="mt-16 font-wed-sans text-sm text-[var(--wed-cream)]/70">
              Hosted with love by{" "}
              <Link href="/" className="text-[var(--wed-cream)] underline decoration-[var(--wed-gold)] underline-offset-4">
                The City Builders
              </Link>
            </p>
          </Rise>
        </div>
      </footer>
    </>
  );
}
