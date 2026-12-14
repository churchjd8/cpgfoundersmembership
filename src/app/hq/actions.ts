"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { ADMIN_COOKIE, isValidToken } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { syncGranolaIndex } from "@/lib/granola-index";

async function requireAuth() {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!(await isValidToken(token))) throw new Error("unauthorized");
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("storage unavailable");
  return supabase;
}

export async function toggleItem(id: string, done: boolean) {
  const supabase = await requireAuth();
  await supabase
    .from("hq_items")
    .update({ done, done_at: done ? new Date().toISOString() : null })
    .eq("id", id);
  revalidatePath("/hq");
}

export async function addItem(formData: FormData) {
  const supabase = await requireAuth();
  const text = String(formData.get("text") || "").trim().slice(0, 300);
  const owner = formData.get("owner") === "joshua" ? "joshua" : "jeff";
  if (!text) return;
  await supabase.from("hq_items").insert({ text, owner });
  revalidatePath("/hq");
}

export async function removeItem(id: string) {
  const supabase = await requireAuth();
  await supabase.from("hq_items").delete().eq("id", id);
  revalidatePath("/hq");
}

/** Pull any new Granola notes into the index right now. */
export async function syncNotes(): Promise<string> {
  await requireAuth();
  try {
    const r = await syncGranolaIndex();
    revalidatePath("/hq");
    return r.added ? `Pulled ${r.added} new call ${r.added === 1 ? "note" : "notes"}.` : "Already up to date.";
  } catch (err) {
    return `Sync failed: ${err instanceof Error ? err.message : String(err)}`;
  }
}
