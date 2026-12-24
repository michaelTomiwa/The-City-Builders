/*
  Weddings hosted on the church site, e.g. /wedding/olalekan-and-christiana.
  Everything a couple's page shows lives here: edit this file to change the
  date, venues, story, colours or gift details.

  Times are Lagos time. Lines marked "PLACEHOLDER" are waiting on the couple.
*/

export type WeddingEvent = {
  id: string;
  name: string;
  short: string; // the tab label: "Engagement", "Church", "Reception"
  date: string; // YYYY-MM-DD
  start: string; // HH:MM, Lagos time
  end: string;
  venue: string;
  address: string;
  /** Exact pin for the map and ride buttons. Without it they search by venue name. */
  lat?: number;
  lng?: number;
  dress?: string;
  note?: string;
};

/** One stop on the "how we met" journey: a pin on the map and the chat that happened there. */
export type Chapter = {
  when: string;
  place: string;
  x: number; // where the pin sits on the map, 0 to 100 across
  y: number; // 0 to 100 down
  title: string;
  text: string;
  chat: { from: "him" | "her"; text: string; time?: string }[];
  voiceNote?: { src: string; label: string; seconds: number };
};

export type Fabric = {
  id: string;
  for: string; // who wears it
  name: string;
  texture: "lace" | "damask" | "satin";
  shades: { name: string; hex: string }[];
  price?: string;
  note?: string;
};

export type Wedding = {
  slug: string;
  groom: string;
  bride: string;
  groomFull: string;
  brideFull: string;
  brideCalled: string; // what friends call her: "Mide"
  family: string; // "The Daramolas"
  monogram: string; // on the seal that opens the page
  hashtag: string;
  city: string;
  verse: { text: string; ref: string };
  welcome: string;
  rsvpBy: string; // YYYY-MM-DD
  mainEvent: string; // id of the event the countdown counts to
  events: WeddingEvent[];
  story: Chapter[];
  colours: { name: string; hex: string }[];
  asoebi: {
    note: string;
    fabrics: Fabric[];
    whatsapp: string; // who takes aso-ebi orders, e.g. "+234 803 000 0000"
    paystack: string; // a Paystack payment page link, e.g. "https://paystack.com/pay/daramolas27"
    orderBy?: string; // YYYY-MM-DD
  };
  camera: { shots: number; opens: string; reveal: "live" | string }; // reveal: "live" or an ISO time the gallery unlocks
  songsPerGuest: number;
  gifts: { note: string; bank: string; accountName: string; accountNumber: string };
  contact: { name: string; phone: string }[];
};

const weddings: Record<string, Wedding> = {
  "olalekan-and-christiana": {
    slug: "olalekan-and-christiana",
    groom: "Olalekan",
    bride: "Ayomide",
    groomFull: "Daramola Olalekan",
    brideFull: "Ayomide Christiana",
    brideCalled: "Mide",
    family: "The Daramolas",
    monogram: "A&O",
    hashtag: "#BecomingTheDaramolas27",
    city: "Ibadan",
    verse: { text: "A threefold cord is not quickly broken.", ref: "Ecclesiastes 4:12" },
    welcome:
      "Two lives, one cord, and God in the middle of it. Together with our families, we would love you to witness the day we become one, and to celebrate with us after.",
    rsvpBy: "2027-03-20", // PLACEHOLDER: reply-by date
    mainEvent: "wedding",
    events: [
      {
        id: "engagement",
        name: "Traditional engagement",
        short: "Engagement",
        date: "2027-04-09", // PLACEHOLDER: the day before the wedding
        start: "11:00",
        end: "16:00",
        venue: "Venue to be confirmed", // PLACEHOLDER
        address: "Ibadan",
        dress: "Aso-oke and gele in the family colours",
        note: "Families meet, the bride is presented, and the dancing starts.",
      },
      {
        id: "wedding",
        name: "Church service",
        short: "Church",
        date: "2027-04-10",
        start: "10:00",
        end: "12:30",
        venue: "Venue to be confirmed", // PLACEHOLDER: add lat and lng for exact pins
        address: "Ibadan",
        dress: "Formal: wine, blush and gold welcome",
        note: "Vows, prayer and the blessing of the marriage. Please be seated by 9:45.",
      },
      {
        id: "reception",
        name: "Reception",
        short: "Reception",
        date: "2027-04-10",
        start: "14:00",
        end: "19:00",
        venue: "Venue to be confirmed", // PLACEHOLDER
        address: "Ibadan",
        dress: "Your aso-ebi",
        note: "Food, music, toasts and the first dance. Bring your pass.",
      },
    ],
    // PLACEHOLDER: the couple's own story, chats and voice notes.
    story: [
      {
        when: "Campus days",
        place: "TASUED",
        x: 26,
        y: 72,
        title: "Where it all began",
        text: "They met as students at Tai Solarin University of Education (TASUED), Ijagun. A hello on campus became a friendship neither of them saw coming.",
        chat: [
          { from: "him", text: "Hi Ayomide, I really enjoyed your contribution in fellowship today 😊", time: "9:12 PM" },
          { from: "her", text: "Aww thank you! Who is this please? 😅", time: "9:20 PM" },
          { from: "him", text: "Olalekan. Third row, blue shirt. See you at TASUED tomorrow?", time: "9:21 PM" },
        ],
      },
      {
        when: "Friendship",
        place: "Ibadan",
        x: 40,
        y: 46,
        title: "Long calls and road trips",
        text: "Prayer, long calls, honest questions, and learning each other's hearts.",
        chat: [
          { from: "her", text: "Are you still awake? I can't stop thinking about what the pastor said", time: "11:48 PM" },
          { from: "him", text: "Same. Call me? Let's pray about it", time: "11:49 PM" },
        ],
      },
      {
        when: "The question",
        place: "Abuja",
        x: 66,
        y: 24,
        title: "She said yes",
        text: "He asked, she cried, and both families started planning.",
        chat: [
          { from: "her", text: "OLALEKAN 😭😭😭💍", time: "7:03 PM" },
          { from: "him", text: "Is that a yes? 😂", time: "7:03 PM" },
          { from: "her", text: "YES. A thousand times yes ❤️", time: "7:04 PM" },
        ],
        voiceNote: { src: "", label: "Her reaction", seconds: 12 }, // PLACEHOLDER: a link to the real voice note
      },
      {
        when: "April 2027",
        place: "Ibadan",
        x: 40,
        y: 46,
        title: "Forever begins",
        text: "Before God, family and friends, two become one.",
        chat: [{ from: "him", text: "See you at the altar, Mrs Daramola 💒", time: "6:00 AM" }],
      },
    ],
    colours: [
      { name: "Deep plum", hex: "#5E1A47" },
      { name: "Burgundy", hex: "#5A0F2E" },
      { name: "Champagne gold", hex: "#D6B36E" },
      { name: "Ivory", hex: "#F3E6C8" },
      { name: "Sage green", hex: "#8E9B63" },
      { name: "Peach", hex: "#F6B896" },
      { name: "Coral pink", hex: "#EE7C74" },
      { name: "Bronze", hex: "#B0683A" },
    ],
    asoebi: {
      note: "Wear the colours of the day. Pick your group, see the fabric, then order straight from the family.",
      fabrics: [
        // PLACEHOLDER: real fabrics and prices
        {
          id: "family",
          for: "Families of the couple",
          name: "Plum damask & champagne gele",
          texture: "damask",
          shades: [
            { name: "Deep plum", hex: "#5E1A47" },
            { name: "Burgundy", hex: "#5A0F2E" },
            { name: "Champagne gold", hex: "#D6B36E" },
          ],
          price: "Price to be confirmed",
          note: "Aso-oke gele included.",
        },
        {
          id: "friends",
          for: "Friends of the couple",
          name: "Ivory French lace",
          texture: "lace",
          shades: [
            { name: "Ivory", hex: "#E9D9B4" },
            { name: "Peach", hex: "#F6B896" },
            { name: "Coral pink", hex: "#EE7C74" },
          ],
          price: "Price to be confirmed",
          note: "Pair with gold accessories.",
        },
        {
          id: "church",
          for: "Church family",
          name: "Satin in sage, champagne or bronze",
          texture: "satin",
          shades: [
            { name: "Sage green", hex: "#8E9B63" },
            { name: "Champagne gold", hex: "#D6B36E" },
            { name: "Bronze", hex: "#B0683A" },
          ],
          price: "Price to be confirmed",
        },
      ],
      whatsapp: "", // PLACEHOLDER
      paystack: "", // PLACEHOLDER
      orderBy: "2027-03-01", // PLACEHOLDER
    },
    camera: { shots: 15, opens: "2027-04-09T00:00:00+01:00", reveal: "2027-04-11T09:00:00+01:00" },
    songsPerGuest: 3,
    gifts: {
      note: "Your presence and your prayers are the gift we want most. If you would like to bless us further, you can send a gift here.",
      bank: "", // PLACEHOLDER
      accountName: "",
      accountNumber: "",
    },
    contact: [], // PLACEHOLDER: [{ name: "Aunty Bisi (bride's family)", phone: "+234 ..." }]
  },
};

export function getWedding(slug: string) {
  return weddings[slug] ?? null;
}

export function weddingSlugs() {
  return Object.keys(weddings);
}

/** An ISO time for a Lagos date and clock time. */
export function lagosIso(date: string, time: string) {
  return `${date}T${time}:00+01:00`;
}

export function eventLabel(e: WeddingEvent) {
  const d = new Date(`${e.date}T12:00:00+01:00`);
  return {
    weekday: d.toLocaleDateString("en-GB", { weekday: "long", timeZone: "Africa/Lagos" }),
    day: d.toLocaleDateString("en-GB", { day: "numeric", timeZone: "Africa/Lagos" }),
    month: d.toLocaleDateString("en-GB", { month: "long", timeZone: "Africa/Lagos" }),
    year: d.toLocaleDateString("en-GB", { year: "numeric", timeZone: "Africa/Lagos" }),
    time: `${clock(e.start)} to ${clock(e.end)}`,
  };
}

function clock(t: string) {
  const [h, m] = t.split(":").map(Number);
  const hour = h % 12 || 12;
  return `${hour}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
}

const place = (e: WeddingEvent) => `${e.venue}, ${e.address}`;

/** Directions, and a ride there, for one venue. */
export function rideLinks(e: WeddingEvent) {
  const pin = e.lat != null && e.lng != null ? `${e.lat},${e.lng}` : null;
  const google = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(pin ?? place(e))}`;
  const uber = new URLSearchParams({ action: "setPickup", pickup: "my_location", "dropoff[nickname]": e.venue, "dropoff[formatted_address]": place(e) });
  if (pin) {
    uber.set("dropoff[latitude]", String(e.lat));
    uber.set("dropoff[longitude]", String(e.lng));
  }
  return {
    google,
    apple: `https://maps.apple.com/?daddr=${encodeURIComponent(pin ?? place(e))}`,
    uber: `https://m.uber.com/ul/?${uber}`,
    // Bolt has no public link that fills in the destination, so the button copies the address and opens the app.
    bolt: "bolt://",
    address: place(e),
  };
}

export function mapLink(e: WeddingEvent) {
  return rideLinks(e).google;
}

export function googleCalendarLink(w: Wedding, e: WeddingEvent) {
  const fmt = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${w.bride} & ${w.groom}: ${e.name}`,
    dates: `${fmt(lagosIso(e.date, e.start))}/${fmt(lagosIso(e.date, e.end))}`,
    location: `${e.venue}, ${e.address}`,
    details: `${w.hashtag}`,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** All the events as an .ics file for Apple / Outlook calendars. */
export function weddingIcs(w: Wedding, site: string) {
  const fmt = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//The City Builders//Wedding//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const e of w.events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${w.slug}-${e.id}@citybuilders`,
      `DTSTAMP:${fmt(lagosIso(e.date, e.start))}`,
      `DTSTART:${fmt(lagosIso(e.date, e.start))}`,
      `DTEND:${fmt(lagosIso(e.date, e.end))}`,
      `SUMMARY:${esc(`${w.bride} & ${w.groom}: ${e.name}`)}`,
      `LOCATION:${esc(`${e.venue}, ${e.address}`)}`,
      `DESCRIPTION:${esc(`${w.hashtag}\n${site}/wedding/${w.slug}`)}`,
      "END:VEVENT"
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
