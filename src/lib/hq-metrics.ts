// Numbers tracked over time on /hq: book sales, LinkedIn followers, email list,
// WhatsApp group. One row per metric per day in hq_metrics.
import { getSupabaseAdmin } from "@/lib/supabase";

export const METRICS = ["books", "linkedin", "email", "whatsapp"] as const;
export type Metric = (typeof METRICS)[number];
export type Point = { day: string; value: number };

export function todayPT(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date());
}

export async function getMetrics(): Promise<Record<Metric, Point[]>> {
  const out: Record<Metric, Point[]> = { books: [], linkedin: [], email: [], whatsapp: [] };
  const supabase = getSupabaseAdmin();
  if (!supabase) return out;
  const { data } = await supabase.from("hq_metrics").select("metric,day,value").order("day", { ascending: true });
  for (const r of data || []) {
    if ((METRICS as readonly string[]).includes(r.metric)) out[r.metric as Metric].push({ day: r.day, value: r.value });
  }
  return out;
}

export async function saveMetric(metric: Metric, value: number, note?: string, day?: string) {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("storage unavailable");
  const { error } = await supabase
    .from("hq_metrics")
    .upsert({ metric, day: day || todayPT(), value: Math.round(value), note: note ?? null, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}

/** Subscribed contacts in Kajabi. Filters are unreliable there, so page through everyone. */
export async function countKajabiSubscribers(): Promise<number> {
  const tokenRes = await fetch("https://api.kajabi.com/v1/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "curl/8.5.0" },
    body: new URLSearchParams({
      client_id: process.env.KAJABI_API_KEY!,
      client_secret: process.env.KAJABI_API_SECRET!,
      grant_type: "client_credentials",
    }),
  });
  if (!tokenRes.ok) throw new Error("Kajabi auth failed");
  const token = (await tokenRes.json()).access_token as string;

  let url: string | null = "https://api.kajabi.com/v1/contacts?page[size]=100";
  let subscribed = 0;
  for (let page = 0; url && page < 300; page++) {
    const res: Response = await fetch(url, { headers: { Authorization: `Bearer ${token}`, "User-Agent": "curl/8.5.0" } });
    if (!res.ok) throw new Error(`Kajabi contacts ${res.status}`);
    const json = (await res.json()) as { data: { attributes: { subscribed?: boolean } }[]; links?: { next?: string | null } };
    for (const c of json.data) if (c.attributes.subscribed) subscribed++;
    url = json.links?.next || null;
  }
  return subscribed;
}
