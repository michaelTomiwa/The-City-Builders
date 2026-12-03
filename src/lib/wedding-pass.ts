import { supabase } from "@/lib/supabase";
import { eventLabel, getWedding, type Wedding } from "@/lib/wedding";

export type PassRow = { wedding: string; name: string; attending: boolean; guests: number; events: string[]; table_no: string | null; checked_in_at: string | null; created_at: string };

/** A guest's pass by its code, for this wedding only. */
export async function loadPass(slug: string, code: string): Promise<{ w: Wedding; pass: PassRow } | null> {
  const w = getWedding(slug);
  if (!w || !/^[A-Za-z0-9]{8}$/.test(code)) return null;
  const { data } = await supabase.rpc("wedding_pass", { p_code: code });
  const pass = (Array.isArray(data) ? data[0] : data) as PassRow | undefined;
  if (!pass || pass.wedding !== w.slug || !pass.attending) return null;
  return { w, pass };
}

export function passDate(w: Wedding) {
  const main = w.events.find((e) => e.id === w.mainEvent) ?? w.events[0];
  const d = eventLabel(main);
  return `${d.weekday} ${d.day} ${d.month} ${d.year}`;
}
