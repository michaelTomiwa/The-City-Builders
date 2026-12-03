"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase-server";

async function usher() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sign in to check guests in.");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || profile.role === "member") throw new Error("Only church admins can check guests in.");
  return supabase;
}

/** Marks a pass as used at the door. A second scan finds it already used. */
export async function checkIn(formData: FormData) {
  const supabase = await usher();
  const code = String(formData.get("code") ?? "").toUpperCase();
  const slug = String(formData.get("slug") ?? "");
  const undo = formData.get("undo") === "1";
  const q = supabase.from("wedding_rsvps").update({ checked_in_at: undo ? null : new Date().toISOString() }).eq("code", code);
  const { error } = undo ? await q : await q.is("checked_in_at", null);
  if (error) throw new Error(error.message);
  revalidatePath(`/wedding/${slug}/pass/${code}`);
  revalidatePath("/admin/weddings");
}

export async function setTable(formData: FormData) {
  const supabase = await usher();
  const code = String(formData.get("code") ?? "").toUpperCase();
  const slug = String(formData.get("slug") ?? "");
  const table = String(formData.get("table") ?? "").trim().slice(0, 20) || null;
  const { error } = await supabase.from("wedding_rsvps").update({ table_no: table }).eq("code", code);
  if (error) throw new Error(error.message);
  revalidatePath(`/wedding/${slug}/pass/${code}`);
  revalidatePath("/admin/weddings");
}
