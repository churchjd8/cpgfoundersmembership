// Daily pre-call brief: storage + the email Jeff gets at 8am PT.
import { getSupabaseAdmin } from "@/lib/supabase";

export type BriefMeeting = {
  time: string; // "9:30 AM"
  title: string;
  who?: string; // "Paige + Julie (Benny)"
  kind?: "client" | "prospect" | "partner" | "team" | "other";
  headsUp: string; // 2-4 sentences
  lastCall?: string; // "Dec 2: Costco discussion"
  since?: string[]; // short bullets: emails / developments since the last call
  watch?: string; // one line: the thing not to miss
  clientEmail?: string; // roster email, links to the client page
};

export type BriefPayload = {
  date: string; // YYYY-MM-DD (PT)
  headline?: string; // one line on the shape of the day
  meetings: BriefMeeting[];
  skipped?: string[]; // events deliberately not briefed
  upcoming?: { when: string; title: string; who?: string }[]; // next 7 days, dashboard only
};

/** Marks the brief high importance, which Outlook shows as a red "!" in the inbox list. */
export const BRIEF_HEADERS = {
  Importance: "high",
  "X-Priority": "1",
  "X-MSMail-Priority": "High",
};

export const HQ_URL = "https://cpgfoundersgroup.com/hq";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function prettyDate(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

// The green dot is the color cue in Jeff's Outlook list, next to the red "!" from BRIEF_HEADERS.
export function briefSubject(p: BriefPayload): string {
  const n = p.meetings.length;
  return `🟢 TODAY'S CALLS: ${prettyDate(p.date)} (${n} ${n === 1 ? "meeting" : "meetings"})`;
}

export function renderBriefHtml(p: BriefPayload): string {
  const blocks = p.meetings
    .map((m) => {
      const since = (m.since || []).length
        ? `<ul style="margin:8px 0 0;padding-left:18px;color:#3d4a43;font-size:14px;line-height:1.5">${(m.since || [])
            .map((s) => `<li>${esc(s)}</li>`)
            .join("")}</ul>`
        : "";
      const last = m.lastCall
        ? `<div style="margin-top:8px;font-size:13px;color:#6b7a72">Last call: ${esc(m.lastCall)}</div>`
        : "";
      const watch = m.watch
        ? `<div style="margin-top:8px;font-size:14px;color:#1f2b25"><strong>Watch for:</strong> ${esc(m.watch)}</div>`
        : "";
      return `<tr><td style="padding:18px 0;border-top:1px solid #e3e8e4">
<div style="font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#2f6b4f;font-weight:700">${esc(m.time)}</div>
<div style="font-size:17px;font-weight:700;color:#14201a;margin-top:2px">${esc(m.title)}</div>
${m.who ? `<div style="font-size:13px;color:#6b7a72;margin-top:2px">${esc(m.who)}</div>` : ""}
<div style="font-size:15px;line-height:1.55;color:#1f2b25;margin-top:8px">${esc(m.headsUp)}</div>
${since}${last}${watch}
</td></tr>`;
    })
    .join("");

  const skipped = (p.skipped || []).length
    ? `<tr><td style="padding:14px 0;border-top:1px solid #e3e8e4;font-size:13px;color:#6b7a72">Also on the calendar: ${esc((p.skipped || []).join(" · "))}</td></tr>`
    : "";

  return `<!doctype html><html><body style="margin:0;background:#f5f7f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f7f5"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;background:#ffffff;border-radius:10px;padding:26px 28px">
<tr><td bgcolor="#2f6b4f" style="background:#2f6b4f;border-radius:8px;padding:16px 18px">
<div style="font-size:13px;color:#d5e6dc">${esc(prettyDate(p.date))}</div>
<div style="font-size:22px;font-weight:800;color:#ffffff;margin-top:2px">Your calls today</div>
</td></tr>
<tr><td style="padding:6px 0 14px">
${p.headline ? `<div style="font-size:15px;line-height:1.5;color:#3d4a43;margin-top:8px">${esc(p.headline)}</div>` : ""}
</td></tr>
${blocks}${skipped}
<tr><td style="padding-top:18px;border-top:1px solid #e3e8e4;font-size:13px;color:#6b7a72">
Everything in one place: <a href="${HQ_URL}" style="color:#2f6b4f;font-weight:600">${HQ_URL.replace("https://", "")}</a>
</td></tr>
</table></td></tr></table></body></html>`;
}

export function renderBriefText(p: BriefPayload): string {
  const lines = [`Your calls today, ${prettyDate(p.date)}`, ""];
  if (p.headline) lines.push(p.headline, "");
  for (const m of p.meetings) {
    lines.push(`${m.time}  ${m.title}${m.who ? ` (${m.who})` : ""}`, m.headsUp);
    for (const s of m.since || []) lines.push(`- ${s}`);
    if (m.lastCall) lines.push(`Last call: ${m.lastCall}`);
    if (m.watch) lines.push(`Watch for: ${m.watch}`);
    lines.push("");
  }
  if ((p.skipped || []).length) lines.push(`Also on the calendar: ${(p.skipped || []).join(" · ")}`, "");
  lines.push(`Everything in one place: ${HQ_URL}`);
  return lines.join("\n");
}

export async function saveBrief(p: BriefPayload, sentTo: string[] | null): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return false;
  const row: Record<string, unknown> = {
    brief_date: p.date,
    payload: p,
    updated_at: new Date().toISOString(),
  };
  if (sentTo) {
    row.sent_at = new Date().toISOString();
    row.sent_to = sentTo;
  }
  const { error } = await supabase.from("daily_briefs").upsert(row);
  if (error) console.error("[brief] save failed:", error.message);
  return !error;
}

export async function getBrief(date: string): Promise<{ payload: BriefPayload; sent_at: string | null } | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;
  const { data } = await supabase.from("daily_briefs").select("payload,sent_at").eq("brief_date", date).maybeSingle();
  return (data as { payload: BriefPayload; sent_at: string | null } | null) ?? null;
}

export async function getLatestBrief(): Promise<{ payload: BriefPayload; sent_at: string | null } | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;
  const { data } = await supabase
    .from("daily_briefs")
    .select("payload,sent_at")
    .order("brief_date", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as { payload: BriefPayload; sent_at: string | null } | null) ?? null;
}

export function briefAuthorized(request: Request): boolean {
  const token = process.env.BRIEF_TOKEN;
  if (!token) return false;
  return request.headers.get("authorization") === `Bearer ${token}`;
}
