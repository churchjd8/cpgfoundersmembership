// Context for the daily pre-call brief agent.
//
//   POST /api/brief/context        Authorization: Bearer <BRIEF_TOKEN>
//   { events: [{ id, title, start, attendees: [email, ...] }] }
//
// Refreshes the Granola index, then for each event returns the matching roster
// client (if any) and the most relevant earlier Granola notes. The agent adds
// email context itself (it has Jeff's inbox) and writes the brief.
import { NextResponse } from "next/server";
import { briefAuthorized } from "@/lib/brief";
import { syncGranolaIndex, findPastNotes } from "@/lib/granola-index";
import { getRoster } from "@/lib/admin-data";
import { isInternalEmail } from "@/lib/client-routing";
import { getSupabaseAdmin } from "@/lib/supabase";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

type EventIn = { id?: string; title?: string; start?: string; attendees?: string[] };

const SUMMARY_CAP = 6000;
// Jeff's own addresses: never an "external attendee".
const JEFF_SELF = new Set(["jeff@teamchurch.co", "jeff@drinkproda.com", "jeff@cpgfoundersgroup.com"]);

export async function POST(request: Request) {
  if (!briefAuthorized(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as { events?: EventIn[] };
  const events = Array.isArray(body.events) ? body.events.slice(0, 30) : [];

  let index: unknown = null;
  try {
    index = await syncGranolaIndex();
  } catch (err) {
    index = { error: err instanceof Error ? err.message : String(err) };
  }

  const roster = await getRoster().catch(() => []);
  const supabase = getSupabaseAdmin();
  const { data: metaRows } = supabase
    ? await supabase.from("admin_clients").select("email,alt_emails,notes,product,start_date")
    : { data: [] };
  const metaByEmail = new Map<string, { notes: string | null; product: string | null; start_date: string | null; primary: string }>();
  for (const m of metaRows || []) {
    const v = { notes: m.notes, product: m.product, start_date: m.start_date, primary: (m.email as string).toLowerCase() };
    metaByEmail.set(v.primary, v);
    for (const alt of (m.alt_emails as string[] | null) || []) metaByEmail.set(alt.toLowerCase(), v);
  }
  const rosterByEmail = new Map(roster.map((r) => [r.email.toLowerCase(), r]));
  const rosterByDomain = new Map<string, (typeof roster)[number]>();
  const GENERIC = new Set(["gmail.com", "yahoo.com", "icloud.com", "outlook.com", "hotmail.com", "me.com", "aol.com"]);
  for (const r of roster) {
    const d = r.email.split("@")[1]?.toLowerCase();
    if (d && !GENERIC.has(d)) rosterByDomain.set(d, r);
  }

  const out = [];
  for (const ev of events) {
    const all = (ev.attendees || []).map((e) => String(e).trim().toLowerCase()).filter((e) => e.includes("@"));
    const external = all.filter((e) => !isInternalEmail(e) && !JEFF_SELF.has(e));

    let client = null;
    for (const e of external) {
      const primary = metaByEmail.get(e)?.primary;
      const r = rosterByEmail.get(primary || e) || rosterByDomain.get(e.split("@")[1]);
      if (r) {
        const meta = metaByEmail.get(r.email.toLowerCase());
        client = {
          email: r.email,
          name: r.name,
          business: r.business,
          monthly: r.amount,
          stripeStatus: r.stripeStatus,
          nextCharge: r.nextCharge,
          product: meta?.product ?? null,
          clientSince: meta?.start_date ?? null,
          notes: meta?.notes ?? null,
        };
        break;
      }
    }

    const before = ev.start || new Date().toISOString();
    const past = await findPastNotes({ title: ev.title || "", externalEmails: external, before, limit: 4 });

    out.push({
      id: ev.id ?? null,
      title: ev.title ?? null,
      start: ev.start ?? null,
      externalAttendees: external,
      client,
      lastMeetingDate: past.map((n) => n.meeting_date || "").sort().pop() || null,
      pastNotes: past.map((n) => ({
        title: n.title,
        date: n.meeting_date,
        match: n.match,
        sharedAttendees: n.shared,
        attendees: n.attendees,
        url: n.web_url,
        summary: n.summary && n.summary.length > SUMMARY_CAP ? `${n.summary.slice(0, SUMMARY_CAP)}\n[truncated]` : n.summary,
      })),
    });
  }

  return NextResponse.json({ ok: true, index, events: out });
}
