import { cookies } from "next/headers";
import { supabase } from "@/lib/supabase";

/* The couple's and ushers' access: a private host key per wedding, kept on
   their phone as a cookie once they open the host link. */

export const hostCookie = (slug: string) => `wh_${slug.replace(/[^a-z0-9]/gi, "_")}`;

export async function hostKey(slug: string) {
  return (await cookies()).get(hostCookie(slug))?.value ?? null;
}

export async function hostOk(slug: string, key: string | null) {
  if (!key) return false;
  const { data } = await supabase.rpc("wedding_host_ok", { p_wedding: slug, p_key: key });
  return data === true;
}

export type GuestRow = {
  code: string | null;
  name: string;
  phone: string | null;
  attending: boolean;
  guests: number;
  events: string[];
  note: string | null;
  table_no: string | null;
  checked_in_at: string | null;
  created_at: string;
};

/** The full list, or null when this phone has no valid host key. */
export async function hostList(slug: string): Promise<GuestRow[] | null> {
  const key = await hostKey(slug);
  if (!key) return null;
  const { data, error } = await supabase.rpc("wedding_host_list", { p_wedding: slug, p_key: key });
  if (error) return null;
  return (data ?? []) as GuestRow[];
}

export type Seats = { seats: number; taken: number; left: number };

/** The seat cap and how many are left, or null if this wedding has no cap. */
export async function seatsFor(slug: string): Promise<Seats | null> {
  const { data } = await supabase.rpc("wedding_seats", { p_wedding: slug });
  const row = (Array.isArray(data) ? data[0] : data) as { seats: number; taken: number; seats_left: number } | undefined;
  return row ? { seats: row.seats, taken: row.taken, left: row.seats_left } : null;
}
