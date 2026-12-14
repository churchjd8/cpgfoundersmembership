// Full index of Jeff's Granola notes in Supabase (`granola_notes`), keyed by the
// emails on each meeting. The client-routed `call_notes` table only holds notes
// we could pin to a paying client; the daily brief needs "last time we met" for
// ANY meeting, so this indexes everything.
import { listNotesSince, getNote, noteEmails, noteMeetingDate, noteAttendeeLabels } from "@/lib/granola";
import { getSupabaseAdmin } from "@/lib/supabase";

const BACKFILL_DAYS = 150;
const MAX_PER_SYNC = 80;

export type IndexedNote = {
  id: string;
  title: string | null;
  meeting_date: string | null;
  emails: string[];
  attendees: string[];
  summary: string | null;
  web_url: string | null;
};

/**
 * Pull any Granola notes we have not indexed yet (newest first, capped per
 * call). Notes without a summary yet are skipped so they get picked up on a
 * later run once Granola has finished writing them.
 */
export async function syncGranolaIndex(): Promise<{ listed: number; added: number; remaining: number }> {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("storage unavailable");

  const since = new Date(Date.now() - BACKFILL_DAYS * 86400000).toISOString();
  const summaries = await listNotesSince(since);

  const { data: have } = await supabase.from("granola_notes").select("id");
  const known = new Set((have || []).map((r) => r.id as string));
  const fresh = summaries
    .filter((n) => !known.has(n.id))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const batch = fresh.slice(0, MAX_PER_SYNC);

  let added = 0;
  for (const s of batch) {
    try {
      const d = await getNote(s.id);
      const summary = d.summary_markdown || d.summary_text || null;
      if (!summary) continue;
      const { error } = await supabase.from("granola_notes").upsert({
        id: d.id,
        title: d.title || d.calendar_event?.event_title || null,
        meeting_date: noteMeetingDate(d),
        emails: noteEmails(d),
        attendees: noteAttendeeLabels(d),
        summary,
        web_url: d.web_url,
        note_created_at: d.created_at,
        synced_at: new Date().toISOString(),
      });
      if (!error) added++;
      else console.error("[granola-index] upsert failed:", error.message);
    } catch (err) {
      console.error(`[granola-index] note ${s.id} failed:`, err);
    }
  }
  return { listed: summaries.length, added, remaining: Math.max(0, fresh.length - batch.length) };
}

const norm = (s: string | null | undefined) =>
  (s || "").toLowerCase().replace(/\(.*?\)/g, " ").replace(/[^a-z0-9]+/g, " ").trim();

export type PastNoteMatch = IndexedNote & {
  match: "same-title" | "shared-attendees" | "mentions-topic";
  shared: string[];
};

// Words too common in Jeff's meeting titles to identify a topic.
const STOP = new Set([
  "proda", "meeting", "weekly", "discussion", "update", "review", "block", "connect", "church",
  "sales", "team", "group", "working", "session", "intro", "call", "sync", "with", "and",
]);
function topicPhrases(title: string): string[] {
  const words = norm(title).split(" ").filter((w) => w.length >= 4 && !STOP.has(w));
  // Prefer adjacent pairs ("harris teeter"); fall back to single long words.
  const pairs: string[] = [];
  for (let i = 0; i < words.length - 1; i++) pairs.push(`${words[i]} ${words[i + 1]}`);
  return [...pairs, ...words.filter((w) => w.length >= 6)].slice(0, 4);
}

/**
 * Earlier notes relevant to an upcoming meeting. A note qualifies if it has the
 * same title (recurring meetings) or shares at least one external attendee.
 * Ranked: same title first, then attendee overlap, then recency.
 */
export async function findPastNotes(opts: {
  title: string;
  externalEmails: string[];
  before: string; // ISO; only notes strictly before this
  limit?: number;
}): Promise<PastNoteMatch[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return [];
  const emails = opts.externalEmails.map((e) => e.toLowerCase());
  const title = norm(opts.title);

  const cols = "id,title,meeting_date,emails,attendees,summary,web_url";
  const [byEmail, recent] = await Promise.all([
    emails.length
      ? supabase.from("granola_notes").select(cols).overlaps("emails", emails).lt("meeting_date", opts.before).order("meeting_date", { ascending: false }).limit(40)
      : Promise.resolve({ data: [] as IndexedNote[] }),
    supabase.from("granola_notes").select(cols).lt("meeting_date", opts.before).order("meeting_date", { ascending: false }).limit(400),
  ]);

  // Notes that talk about this meeting's topic even with different people on
  // the call (e.g. an internal sales meeting that covered "Harris Teeter").
  const topical = new Set<string>();
  const phrases = topicPhrases(opts.title);
  const topicRows: IndexedNote[] = [];
  for (const ph of phrases.slice(0, 3)) {
    const { data } = await supabase
      .from("granola_notes")
      .select(cols)
      .or(`title.ilike.%${ph}%,summary.ilike.%${ph}%`)
      .lt("meeting_date", opts.before)
      .order("meeting_date", { ascending: false })
      .limit(4);
    for (const n of (data || []) as IndexedNote[]) {
      topical.add(n.id);
      topicRows.push(n);
    }
  }

  const pool = new Map<string, IndexedNote>();
  for (const n of topicRows) pool.set(n.id, n);
  for (const n of (byEmail.data || []) as IndexedNote[]) pool.set(n.id, n);
  for (const n of (recent.data || []) as IndexedNote[]) {
    if (title && norm(n.title) === title) pool.set(n.id, n);
  }

  const scored = [...pool.values()].map((n) => {
    const shared = (n.emails || []).filter((e) => emails.includes(e));
    const sameTitle = Boolean(title) && norm(n.title) === title;
    const union = new Set([...(n.emails || []), ...emails]).size || 1;
    return {
      note: {
        ...n,
        match: sameTitle ? "same-title" : topical.has(n.id) ? "mentions-topic" : "shared-attendees",
        shared,
      } as PastNoteMatch,
      // Same-title (recurring) notes rank purely by recency among themselves.
      score: sameTitle ? 2 : (topical.has(n.id) ? 0.6 : 0) + shared.length / union,
    };
  });
  scored.sort(
    (a, b) => b.score - a.score || (b.note.meeting_date || "").localeCompare(a.note.meeting_date || ""),
  );
  return scored.slice(0, opts.limit ?? 4).map((s) => s.note);
}
