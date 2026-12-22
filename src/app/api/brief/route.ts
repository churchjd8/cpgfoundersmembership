// Store the daily pre-call brief and email it.
//
//   POST /api/brief                Authorization: Bearer <BRIEF_TOKEN>
//   { date, headline?, meetings: [...], skipped?, send?: boolean, test?: boolean }
//
// send=true emails the brief (default recipient jeff@teamchurch.co, cc Joshua).
// test=true sends ONLY to Joshua, and does not mark the day as sent. A day that
// was already sent is not re-sent unless force=true, so a retried run can never
// double-email Jeff.
import { NextResponse } from "next/server";
import { Resend } from "resend";
import {
  BRIEF_HEADERS,
  briefAuthorized,
  briefSubject,
  getBrief,
  renderBriefHtml,
  renderBriefText,
  saveBrief,
  type BriefPayload,
} from "@/lib/brief";

export const dynamic = "force-dynamic";

const FROM = "Jeff's Daily Brief <notifications@cpgfoundersgroup.com>";
const JEFF = "jeff@teamchurch.co";
const JOSHUA = "joshua@teamchurch.co";

export async function POST(request: Request) {
  if (!briefAuthorized(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as
    | (BriefPayload & { send?: boolean; test?: boolean; force?: boolean })
    | null;
  if (!body || !/^\d{4}-\d{2}-\d{2}$/.test(body.date || "") || !Array.isArray(body.meetings)) {
    return NextResponse.json({ error: "date (YYYY-MM-DD) and meetings[] are required" }, { status: 400 });
  }

  const meetings = body.meetings
    .filter((m) => m && typeof m.title === "string" && typeof m.headsUp === "string")
    .map((m) => ({
      time: String(m.time || ""),
      title: m.title,
      who: m.who,
      kind: m.kind,
      headsUp: m.headsUp,
      lastCall: m.lastCall,
      since: Array.isArray(m.since) ? m.since.map(String).slice(0, 5) : undefined,
      watch: m.watch,
      clientEmail: m.clientEmail,
    }));
  const payload: BriefPayload = {
    date: body.date,
    headline: body.headline,
    meetings,
    skipped: Array.isArray(body.skipped) ? body.skipped.map(String) : undefined,
    upcoming: Array.isArray(body.upcoming)
      ? body.upcoming
          .filter((u) => u && typeof u.title === "string")
          .slice(0, 25)
          .map((u) => ({ when: String(u.when || ""), title: u.title, who: u.who ? String(u.who) : undefined }))
      : undefined,
  };

  const existing = await getBrief(payload.date);
  const alreadySent = Boolean(existing?.sent_at);
  const wantsSend = Boolean(body.send) && meetings.length > 0;
  const isTest = Boolean(body.test);
  const willSend = wantsSend && (isTest || !alreadySent || Boolean(body.force));

  let sentTo: string[] = [];
  if (willSend) {
    const key = process.env.RESEND_API_KEY;
    if (!key) return NextResponse.json({ error: "RESEND_API_KEY not set" }, { status: 500 });
    const resend = new Resend(key);
    const to = isTest ? [JOSHUA] : [process.env.BRIEF_RECIPIENT || JEFF];
    const cc = isTest ? undefined : [JOSHUA];
    const { error } = await resend.emails.send({
      from: FROM,
      to,
      cc,
      replyTo: JOSHUA,
      headers: BRIEF_HEADERS,
      subject: `${isTest ? "[TEST] " : ""}${briefSubject(payload)}`,
      html: renderBriefHtml(payload),
      text: renderBriefText(payload),
    });
    if (error) {
      console.error("[brief] send failed:", error);
      await saveBrief(payload, null);
      return NextResponse.json({ error: "email send failed", detail: error.message }, { status: 502 });
    }
    sentTo = [...to, ...(cc || [])];
  }

  const saved = await saveBrief(payload, willSend && !isTest ? sentTo : null);
  return NextResponse.json({
    ok: saved,
    saved,
    sent: willSend,
    sentTo,
    skippedSend: wantsSend && !willSend ? "already sent today" : undefined,
    meetings: meetings.length,
  });
}
