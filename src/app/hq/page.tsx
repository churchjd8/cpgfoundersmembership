// Jeff's HQ: one page with everything. Today's calls, two big numbers, the docket (what
// Joshua needs from Jeff), marketing numbers with charts, initiatives, links.
// Gated by the admin password (see middleware GATED_PATHS).
import type { Metadata } from "next";
import Link from "next/link";
import { getHqClients, type HqClient } from "@/lib/hq-clients";
import { getLatestBrief, prettyDate } from "@/lib/brief";
import { getSupabaseAdmin } from "@/lib/supabase";
import { COACHING_CLIENT_GOAL, INITIATIVES, KEY_FOCUS, MARKETING, QUICK_LINKS, REPORTS } from "@/lib/hq-config";
import { getMetrics, type Point } from "@/lib/hq-metrics";
import { Checklist, MetricUpdate, SyncButton, type HqItem } from "./checklist";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Jeff's HQ — CPG Founders Group",
  robots: { index: false, follow: false },
};

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;
const isExternal = (href: string) => href.startsWith("http") || href.startsWith("/hq/file/");

function todayPT(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date());
}
function shortDate(iso: string | null): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", month: "short", day: "numeric" }).format(new Date(iso));
}

function Card({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-white p-5 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-lg font-bold tracking-tight">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  );
}

function A({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return isExternal(href) ? (
    <a href={href} target="_blank" rel="noreferrer" className={className}>
      {children}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

export default async function HqPage() {
  const supabase = getSupabaseAdmin();
  const [clients, metrics, brief, itemsRes] = await Promise.all([
    getHqClients().catch(() => [] as HqClient[]),
    getMetrics(),
    getLatestBrief(),
    supabase
      ? supabase.from("hq_items").select("id,text,owner,link,done").order("created_at", { ascending: true })
      : Promise.resolve({ data: [] }),
  ]);

  const items = ((itemsRes as { data: HqItem[] | null }).data || []) as HqItem[];
  const forJeff = items.filter((i) => i.owner === "jeff");
  const forJoshua = items.filter((i) => i.owner === "joshua");

  const mrr = clients.filter((c) => c.billing === "paying").reduce((sum, c) => sum + c.monthly, 0);
  const label = (c: HqClient) => c.business || c.name;

  const today = todayPT();
  const briefIsToday = brief?.payload.date === today;

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="border-b border-border bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <div className="font-serif text-xl font-bold">Jeff&apos;s HQ</div>
            <div className="text-xs text-muted">{prettyDate(today)}. Everything in one place.</div>
          </div>
          <nav className="flex flex-wrap gap-4 text-sm">
            <a href="#today" className="text-muted hover:text-accent">Today</a>
            <a href="#docket" className="text-muted hover:text-accent">Docket</a>
            <a href="#marketing" className="text-muted hover:text-accent">Marketing</a>
            <a href="#initiatives" className="text-muted hover:text-accent">Initiatives</a>
            <a href="#reports" className="text-muted hover:text-accent">Reports</a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6">
        {/* Today's calls: the 8am brief. Open when it is today's, folded when it is an older one */}
        <section id="today" className="rounded-xl border-2 border-accent bg-white p-5 sm:p-6">
          <details open={briefIsToday}>
            <summary className="cursor-pointer">
              <span className="font-serif text-lg font-bold tracking-tight">
                {briefIsToday ? "Today's calls" : brief ? `Call brief: ${prettyDate(brief.payload.date)}` : "Today's calls"}
              </span>
              <span className="ml-3 text-xs text-muted">
                {brief ? `${brief.payload.meetings.length} meetings · also in your inbox at 8am PT` : "Arrives at 8am PT on days with meetings"}
              </span>
            </summary>
            {brief ? (
              <div className="mt-3">
                {brief.payload.headline ? <p className="mb-2 text-sm text-muted">{brief.payload.headline}</p> : null}
                <ul className="divide-y divide-border">
                  {brief.payload.meetings.map((m, i) => (
                    <li key={i}>
                      <details>
                      <summary className="cursor-pointer py-3">
                        <span className="text-xs font-bold uppercase tracking-wide text-accent">{m.time}</span>
                        <span className="ml-3 font-semibold">{m.title}</span>
                        {m.who ? <span className="ml-2 text-xs text-muted">{m.who}</span> : null}
                      </summary>
                      <div className="pb-4 pl-4">
                      <p className="mt-2 text-sm leading-relaxed">{m.headsUp}</p>
                      {m.since?.length ? (
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                          {m.since.map((x, j) => (
                            <li key={j}>{x}</li>
                          ))}
                        </ul>
                      ) : null}
                      {m.lastCall ? <div className="mt-2 text-xs text-muted">Last call: {m.lastCall}</div> : null}
                      {m.watch ? (
                        <div className="mt-2 text-sm">
                          <span className="font-semibold">Watch for:</span> {m.watch}
                        </div>
                      ) : null}
                      </div>
                      </details>
                    </li>
                  ))}
                </ul>
                {brief.payload.upcoming?.length ? (
                  <p className="border-t border-border pt-3 text-xs text-muted">
                    Coming up: {brief.payload.upcoming.map((u) => `${u.when} ${u.title}`).join(" · ")}
                  </p>
                ) : null}
              </div>
            ) : null}
          </details>
        </section>

        {/* Two big numbers. Client detail stays folded away. */}
        <section className="rounded-xl border border-border bg-white p-6 sm:p-8">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-accent">Clients</div>
              <div className="mt-1 font-serif text-4xl font-bold tracking-tight sm:text-7xl">{clients.length}</div>
              <div className="mt-1 text-sm text-muted">Goal: {COACHING_CLIENT_GOAL}</div>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-accent">MRR</div>
              <div className="mt-1 font-serif text-4xl font-bold tracking-tight sm:text-7xl">{money(mrr)}</div>
              <div className="mt-1 text-sm text-muted">a month from coaching</div>
            </div>
          </div>
          <details id="clients" className="mt-6 border-t border-border pt-4">
            <summary className="cursor-pointer text-sm font-medium text-accent">Show all {clients.length} clients</summary>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <a href={QUICK_LINKS[0].href} target="_blank" rel="noreferrer" className="text-sm text-accent underline">
                Roster spreadsheet
              </a>
              <SyncButton />
            </div>
            <ul className="mt-2 divide-y divide-border">
              {clients.map((c) => (
                <li key={c.email} className="grid gap-x-6 gap-y-2 py-4 sm:grid-cols-[13rem_1fr]">
                  <div>
                    <Link href={`/admin/clients/${encodeURIComponent(c.email)}`} className="font-semibold hover:text-accent">
                      {label(c)}
                    </Link>
                    <div className="text-xs text-muted">{c.name}</div>
                    <div className="mt-1 text-sm">
                      {c.monthly ? `${money(c.monthly)}/mo` : <span className="text-muted">$0</span>}
                      {c.feeUntil ? <span className="ml-2 text-xs text-muted">until {shortDate(`${c.feeUntil}T12:00:00Z`)}</span> : null}
                      {c.billing === "past_due" ? (
                        <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">past due</span>
                      ) : null}
                    </div>
                  </div>
                  <div>
                    <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
                      <span>
                        <span className="text-muted">Last call: </span>
                        {c.lastCallAt ? (
                          <>
                            <span className="font-medium">{shortDate(c.lastCallAt)}</span>
                            {c.lastCallTitle ? <span className="text-muted"> · {c.lastCallTitle}</span> : null}
                          </>
                        ) : (
                          <span className="text-muted">none found</span>
                        )}
                      </span>
                      <span>
                        <span className="text-muted">Next: </span>
                        {c.nextCallAt ? (
                          <>
                            <span className="font-medium">{shortDate(c.nextCallAt)}</span>
                            {c.nextCallTitle ? <span className="text-muted"> · {c.nextCallTitle}</span> : null}
                          </>
                        ) : (
                          <span className="text-muted">nothing booked</span>
                        )}
                      </span>
                    </div>
                    {c.latestNote ? <p className="mt-2 text-sm leading-relaxed">{c.latestNote}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          </details>
        </section>

        {/* On the docket for Jeff */}
        <section id="docket" className="rounded-xl border-2 border-foreground bg-white p-6 sm:p-8">
          <h2 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">On the docket for Jeff</h2>
          <p className="mt-1 text-sm text-muted">What Joshua needs from you. Check it off when it is done.</p>
          <div className="mt-4 text-base">
            <Checklist items={forJeff} owner="jeff" placeholder="Add something Jeff needs to do" />
          </div>
          <details className="mt-6 border-t border-border pt-4" open={forJoshua.some((i) => !i.done)}>
            <summary className="cursor-pointer text-sm font-medium text-accent">
              Need something from Joshua? ({forJoshua.filter((i) => !i.done).length} open)
            </summary>
            <div className="mt-2">
              <Checklist items={forJoshua} owner="joshua" placeholder="Ask Joshua for something" />
            </div>
          </details>
        </section>

        {/* Marketing */}
        <section id="marketing">
          <SectionTitle>Marketing</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {MARKETING.map((m) => {
              const pts = metrics[m.metric];
              const last = pts[pts.length - 1];
              const first = pts[0];
              const gain = last && first ? last.value - first.value : 0;
              return (
                <div key={m.metric} className="rounded-xl border border-border bg-white p-5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-accent">{m.title}</div>
                  <div className="mt-1 font-serif text-5xl font-bold tracking-tight">{last ? last.value.toLocaleString() : "?"}</div>
                  <div className="mt-1 text-sm text-muted">
                    {m.unit}
                    {m.goal ? ` · goal ${m.goal.toLocaleString()}` : ""}
                  </div>
                  <div className="mt-4">
                    <GrowthChart points={pts} />
                  </div>
                  {pts.length > 1 ? (
                    <div className="mt-2 text-sm">
                      <span className="font-semibold">+{gain.toLocaleString()}</span>
                      <span className="text-muted"> since {shortDay(first.day)}</span>
                    </div>
                  ) : null}
                  <p className="mt-2 text-xs leading-snug text-muted">{m.source}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                    {m.links.map((l) => (
                      <A key={l.href} href={l.href} className="text-accent underline">
                        {l.label}
                      </A>
                    ))}
                    {m.metric !== "email" ? <MetricUpdate metric={m.metric} current={last?.value ?? null} /> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Initiatives */}
        <section id="initiatives">
          <SectionTitle>Initiatives</SectionTitle>
          {KEY_FOCUS.length ? (
            <div className="mb-4 rounded-xl border border-border bg-white p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-accent">Key focus right now</div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-base">
                {KEY_FOCUS.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <div className="mt-2 text-xs text-muted">What Joshua is working on this week.</div>
            </div>
          ) : null}
          <div className="divide-y divide-border rounded-xl border border-border bg-white">
            {INITIATIVES.map((i) => (
              <div key={i.name} className="grid gap-x-6 gap-y-2 p-5 sm:grid-cols-[15rem_1fr]">
                <div>
                  <div className="font-semibold">{i.name}</div>
                  <div className="mt-0.5 text-[11px] text-muted">Updated {i.asOf}</div>
                </div>
                <div>
                  <p className="text-sm leading-relaxed">{i.status}</p>
                  <p className="mt-1 text-sm leading-relaxed">
                    <span className="font-semibold">Next: </span>
                    {i.next}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {i.links.map((l) => (
                      <A key={l.href} href={l.href} className="text-accent underline">
                        {l.label}
                      </A>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Reports + links */}
        <div id="reports" className="grid gap-6 lg:grid-cols-2">
          <Card title="Reports from Joshua">
            <LinkList links={REPORTS} />
          </Card>
          <Card title="Quick links">
            <LinkList links={QUICK_LINKS} />
          </Card>
        </div>
      </main>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 font-serif text-2xl font-bold tracking-tight sm:text-3xl">{children}</h2>;
}

function shortDay(day: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }).format(new Date(`${day}T12:00:00Z`));
}

/** One series over time: a line with a soft fill, first and last dates on the axis. */
function GrowthChart({ points }: { points: Point[] }) {
  if (points.length < 2) {
    return (
      <div className="flex h-24 items-center justify-center rounded-lg bg-stone-50 text-xs text-muted">
        The chart starts once there are two readings.
      </div>
    );
  }
  const W = 300;
  const H = 96;
  const pad = 6;
  const t = points.map((p) => new Date(`${p.day}T12:00:00Z`).getTime());
  const v = points.map((p) => p.value);
  const t0 = t[0];
  const t1 = t[t.length - 1];
  const lo = Math.min(...v);
  const hi = Math.max(...v);
  const span = hi - lo || 1;
  const x = (i: number) => pad + ((t[i] - t0) / (t1 - t0 || 1)) * (W - pad * 2);
  const y = (i: number) => H - pad - ((v[i] - lo) / span) * (H - pad * 2);
  const line = points.map((_, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(i).toFixed(1)}`).join(" ");
  const area = `${line} L${x(points.length - 1).toFixed(1)},${H} L${x(0).toFixed(1)},${H} Z`;
  const first = points[0];
  const last = points[points.length - 1];
  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-24 w-full"
        preserveAspectRatio="none"
        role="img"
        aria-label={`${first.value.toLocaleString()} on ${shortDay(first.day)} to ${last.value.toLocaleString()} on ${shortDay(last.day)}`}
      >
        <path d={area} style={{ fill: "var(--accent)", opacity: 0.12 }} />
        <path d={line} style={{ fill: "none", stroke: "var(--accent)", strokeWidth: 2 }} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      <div className="mt-1 flex justify-between text-[11px] text-muted">
        <span>
          {shortDay(first.day)} · {first.value.toLocaleString()}
        </span>
        <span>
          {shortDay(last.day)} · {last.value.toLocaleString()}
        </span>
      </div>
    </div>
  );
}

function LinkList({ links }: { links: { title: string; note: string; href: string }[] }) {
  return (
    <ul className="divide-y divide-border">
      {links.map((l) => (
        <li key={l.href + l.title}>
          <A href={l.href} className="flex items-baseline justify-between gap-4 py-2.5 hover:text-accent">
            <span className="text-sm font-medium">{l.title}</span>
            <span className="text-right text-xs text-muted">{l.note}</span>
          </A>
        </li>
      ))}
    </ul>
  );
}
