// Audience numbers for /hq.
//
//   GET  /api/hq/metrics   daily Vercel cron: counts Kajabi subscribers and
//                          saves today's email list size.
//   POST /api/hq/metrics   Authorization: Bearer <BRIEF_TOKEN>
//        { metric: "books" | "linkedin" | "email" | "whatsapp", value, day?, note? }
import { NextResponse } from "next/server";
import { briefAuthorized } from "@/lib/brief";
import { countKajabiSubscribers, METRICS, saveMetric, type Metric } from "@/lib/hq-metrics";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  const ok = briefAuthorized(request) || (cronSecret && auth === `Bearer ${cronSecret}`) || request.headers.has("x-vercel-cron");
  if (!ok) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const email = await countKajabiSubscribers();
    await saveMetric("email", email, "Kajabi subscribed contacts");
    return NextResponse.json({ ok: true, email });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!briefAuthorized(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { metric?: string; value?: number; day?: string; note?: string } | null;
  const metric = body?.metric as Metric;
  const value = Number(body?.value);
  if (!(METRICS as readonly string[]).includes(metric) || !Number.isFinite(value) || value < 0) {
    return NextResponse.json({ error: "metric and value required" }, { status: 400 });
  }
  if (body?.day && !/^\d{4}-\d{2}-\d{2}$/.test(body.day)) return NextResponse.json({ error: "day must be YYYY-MM-DD" }, { status: 400 });
  await saveMetric(metric, value, body?.note, body?.day);
  return NextResponse.json({ ok: true });
}
