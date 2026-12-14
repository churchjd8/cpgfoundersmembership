// The HQ client tracker, for the morning agent.
//
//   GET  /api/hq/clients    Authorization: Bearer <BRIEF_TOKEN>
//     -> the roster with emails, alt emails and what is on file for each client
//   POST /api/hq/clients    { clients: [{ email, last_call_at?, last_call_title?,
//                              next_call_at?, next_call_title?, latest_note? }] }
//     -> updates only the fields sent. Send null to clear one (e.g. a next call
//        that was cancelled). Emails not on the roster are ignored.
import { NextResponse } from "next/server";
import { briefAuthorized } from "@/lib/brief";
import { getHqClients, HQ_CLIENT_FIELDS } from "@/lib/hq-clients";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!briefAuthorized(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const supabase = getSupabaseAdmin();
  const [clients, altRes] = await Promise.all([
    getHqClients(),
    supabase ? supabase.from("admin_clients").select("email,alt_emails") : Promise.resolve({ data: [] }),
  ]);
  const alts = new Map<string, string[]>();
  for (const r of ((altRes as { data: { email: string; alt_emails: string[] | null }[] | null }).data || []))
    alts.set(r.email.toLowerCase(), r.alt_emails || []);
  return NextResponse.json({
    clients: clients.map((c) => ({
      email: c.email,
      altEmails: alts.get(c.email.toLowerCase()) || [],
      name: c.name,
      business: c.business,
      billing: c.billing,
      monthly: c.monthly,
      lastCallAt: c.lastCallAt,
      lastCallTitle: c.lastCallTitle,
      nextCallAt: c.nextCallAt,
      nextCallTitle: c.nextCallTitle,
      latestNote: c.latestNote,
      latestNoteAt: c.latestNoteAt,
    })),
  });
}

export async function POST(request: Request) {
  if (!briefAuthorized(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "no database" }, { status: 500 });
  const body = (await request.json().catch(() => null)) as { clients?: Record<string, unknown>[] } | null;
  if (!body?.clients?.length) return NextResponse.json({ error: "clients[] required" }, { status: 400 });

  const updated: string[] = [];
  const ignored: string[] = [];
  for (const c of body.clients) {
    const email = String(c.email || "").toLowerCase().trim();
    if (!email) continue;
    const patch: Record<string, unknown> = {};
    for (const f of HQ_CLIENT_FIELDS) {
      if (!(f in c)) continue;
      const v = c[f];
      patch[f] = v === null || v === "" ? null : String(v).slice(0, f === "latest_note" ? 700 : 200);
    }
    if (!Object.keys(patch).length) continue;
    if ("latest_note" in patch) patch.latest_note_at = new Date().toISOString();
    const { data, error } = await supabase
      .from("admin_clients")
      .update(patch)
      .eq("email", email)
      .eq("on_roster", true)
      .select("email");
    if (error) return NextResponse.json({ error: error.message, updated }, { status: 500 });
    (data?.length ? updated : ignored).push(email);
  }
  return NextResponse.json({ ok: true, updated, ignored });
}
