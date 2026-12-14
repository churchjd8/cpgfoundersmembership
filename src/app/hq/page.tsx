// Jeff's HQ: one page with everything. Coaching tracker up top, today's call
// brief, what Joshua needs from Jeff, goal areas, reports, recent call notes.
// Gated by the admin password (see middleware GATED_PATHS).
import type { Metadata } from "next";
import Link from "next/link";
import { getHqClients, type HqClient } from "@/lib/hq-clients";
import { getLatestBrief, prettyDate } from "@/lib/brief";
import { getSupabaseAdmin } from "@/lib/supabase";
import { COACHING_CLIENT_GOAL, GOAL_AREAS, QUICK_LINKS, REPORTS } from "@/lib/hq-config";
import { Checklist, SyncButton, type HqItem } from "./checklist";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Jeff's HQ — CPG Founders Group",
  robots: { index: false, follow: false },
};

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;
const isExternal = (href: string) => href.startsWith("http");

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
  const [clients, brief, itemsRes] = await Promise.all([
    getHqClients().catch(() => [] as HqClient[]),
    getLatestBrief(),
    supabase
      ? supabase.from("hq_items").select("id,text,owner,link,done").order("created_at", { ascending: true })
      : Promise.resolve({ data: [] }),
  ]);

  const items = ((itemsRes as { data: HqItem[] | null }).data || []) as HqItem[];
  const forJeff = items.filter((i) => i.owner === "jeff");
  const forJoshua = items.filter((i) => i.owner === "joshua");

  const paying = clients.filter((c) => c.billing === "paying");
  const pastDue = clients.filter((c) => c.billing === "past_due");
  const notBilling = clients.filter((c) => c.billing === "not_billing");
  const mrr = paying.reduce((s, c) => s + c.monthly, 0);
  const pastDueAmt = pastDue.reduce((s, c) => s + c.monthly, 0);
  const avg = paying.length ? mrr / paying.length : 0;
  const pct = Math.min(100, Math.round((clients.length / COACHING_CLIENT_GOAL) * 100));
  const toGo = Math.max(0, COACHING_CLIENT_GOAL - clients.length);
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
            <a href="#needs" className="text-muted hover:text-accent">Needs from you</a>
            <a href="#goals" className="text-muted hover:text-accent">Goals</a>
            <a href="#clients" className="text-muted hover:text-accent">Clients</a>
            <a href="#reports" className="text-muted hover:text-accent">Reports</a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {/* Tracker: coaching MRR front and center */}
        <section className="rounded-xl border border-border bg-white p-5 sm:p-7">
          <div className="text-xs font-semibold uppercase tracking-wider text-accent">Coaching business</div>
          <div className="mt-2 grid gap-6 sm:grid-cols-[auto_1fr] sm:items-end">
            <div>
              <div className="font-serif text-5xl font-bold tracking-tight">{money(mrr)}</div>
              <div className="mt-1 text-sm text-muted">a month from {paying.length} paying clients</div>
            </div>
            <div>
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium">
                  {clients.length} of {COACHING_CLIENT_GOAL} clients
                </span>
                <span className="text-muted">{toGo ? `${toGo} to go` : "Goal hit"}</span>
              </div>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-stone-200">
                <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
              </div>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Active clients" value={String(clients.length)} />
            <Stat label="Average per paying client" value={`${money(avg)}/mo`} />
            <Stat label="Past due" value={pastDue.length ? `${money(pastDueAmt)}/mo` : "None"} tone={pastDue.length ? "red" : undefined} />
            <Stat label="Not billing yet" value={String(notBilling.length)} tone={notBilling.length ? "red" : undefined} />
          </div>
          {pastDue.length ? <div className="mt-3 text-sm text-red-700">Past due: {pastDue.map(label).join(", ")}</div> : null}
          {notBilling.length ? (
            <div className="mt-1 text-sm text-muted">No active payment on file: {notBilling.map(label).join(", ")}</div>
          ) : null}
        </section>

        <div className="grid gap-6 lg:grid-cols-5">
          {/* Today's calls */}
          <div id="today" className="lg:col-span-3">
            <Card
              title={briefIsToday ? "Today's calls" : brief ? `Last brief: ${prettyDate(brief.payload.date)}` : "Today's calls"}
              right={<span className="text-xs text-muted">Lands in your inbox at 5:30am PT</span>}
            >
              {!brief ? (
                <p className="text-sm text-muted">
                  No brief yet. The first one arrives at 5:30am on the next day you have meetings.
                </p>
              ) : (
                <div>
                  {!briefIsToday ? (
                    <p className="mb-3 text-sm text-muted">Nothing briefed for today. Showing the most recent one.</p>
                  ) : null}
                  {brief.payload.headline ? <p className="mb-2 text-sm text-muted">{brief.payload.headline}</p> : null}
                  <ul className="divide-y divide-border">
                    {brief.payload.meetings.map((m, i) => (
                      <li key={i} className="py-4">
                        <div className="text-xs font-bold uppercase tracking-wide text-accent">{m.time}</div>
                        <div className="mt-0.5 font-semibold">
                          {m.clientEmail ? (
                            <Link href={`/admin/clients/${encodeURIComponent(m.clientEmail)}`} className="hover:text-accent">
                              {m.title}
                            </Link>
                          ) : (
                            m.title
                          )}
                        </div>
                        {m.who ? <div className="text-xs text-muted">{m.who}</div> : null}
                        <p className="mt-2 text-sm leading-relaxed">{m.headsUp}</p>
                        {m.since?.length ? (
                          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                            {m.since.map((s, j) => (
                              <li key={j}>{s}</li>
                            ))}
                          </ul>
                        ) : null}
                        {m.lastCall ? <div className="mt-2 text-xs text-muted">Last call: {m.lastCall}</div> : null}
                        {m.watch ? (
                          <div className="mt-2 text-sm">
                            <span className="font-semibold">Watch for:</span> {m.watch}
                          </div>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                  {brief.payload.skipped?.length ? (
                    <p className="border-t border-border pt-3 text-xs text-muted">
                      Also on the calendar: {brief.payload.skipped.join(" · ")}
                    </p>
                  ) : null}
                </div>
              )}
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-2">
            {/* Needs from Jeff */}
            <div id="needs">
              <Card title="Joshua needs from you">
                <Checklist items={forJeff} owner="jeff" placeholder="Add something Jeff needs to do" />
              </Card>
            </div>
            <Card title="You need from Joshua">
              <Checklist items={forJoshua} owner="joshua" placeholder="Ask Joshua for something" />
            </Card>
            {brief?.payload.upcoming?.length ? (
              <Card title="Coming up this week">
                <ul className="divide-y divide-border text-sm">
                  {brief.payload.upcoming.map((u, i) => (
                    <li key={i} className="py-2">
                      <div className="text-xs text-muted">{u.when}</div>
                      <div className="font-medium">{u.title}</div>
                      {u.who ? <div className="text-xs text-muted">{u.who}</div> : null}
                    </li>
                  ))}
                </ul>
              </Card>
            ) : null}
          </div>
        </div>

        {/* Goal areas */}
        <div id="goals">
          <Card title="Where everything stands">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {GOAL_AREAS.map((g) => (
                <div key={g.area} className="rounded-lg border border-border p-4">
                  <div className="font-semibold">{g.area}</div>
                  <div className="mt-1 text-xs text-muted">Goal: {g.goal}</div>
                  <p className="mt-2 text-sm leading-snug">{g.status}</p>
                  <div className="mt-1 text-[11px] text-muted">Updated {g.asOf}</div>
                  {g.links?.length ? (
                    <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                      {g.links.map((l) => (
                        <A key={l.href} href={l.href} className="text-accent underline">
                          {l.label}
                        </A>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Clients */}
        <div id="clients">
          <Card
            title={`Clients (${clients.length})`}
            right={
              <div className="flex items-center gap-4">
                <a href={QUICK_LINKS[0].href} target="_blank" rel="noreferrer" className="text-sm text-accent underline">
                  Roster spreadsheet
                </a>
                <SyncButton />
              </div>
            }
          >
            <ul className="divide-y divide-border">
              {clients.map((c) => (
                <li key={c.email} className="grid gap-x-6 gap-y-2 py-4 sm:grid-cols-[13rem_1fr]">
                  <div>
                    <Link href={`/admin/clients/${encodeURIComponent(c.email)}`} className="font-semibold hover:text-accent">
                      {label(c)}
                    </Link>
                    <div className="text-xs text-muted">{c.name}</div>
                    <div className="mt-1 text-sm">
                      {c.monthly ? `${money(c.monthly)}/mo` : <span className="text-muted">$0</span>}
                      {c.offStripe ? (
                        <span className="ml-2 text-xs text-muted">
                          {c.offStripe < c.monthly ? `${money(c.offStripe)} of it off Stripe` : "off Stripe"}
                        </span>
                      ) : null}
                      {c.feeUntil ? <span className="ml-2 text-xs text-muted">until {shortDate(`${c.feeUntil}T12:00:00Z`)}</span> : null}
                      {c.billing === "past_due" ? (
                        <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">past due</span>
                      ) : null}
                      {c.billing === "not_billing" ? (
                        <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">not billing</span>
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
                          <span className="font-medium text-amber-700">nothing booked</span>
                        )}
                      </span>
                    </div>
                    {c.latestNote ? <p className="mt-2 text-sm leading-relaxed">{c.latestNote}</p> : null}
                    {c.latestNoteAt ? (
                      <div className="mt-1 text-[11px] text-muted">Note updated {shortDate(c.latestNoteAt)}</div>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>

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

function Stat({ label, value, tone }: { label: string; value: string; tone?: "red" }) {
  return (
    <div className="rounded-lg border border-border px-3 py-2">
      <div className="text-[11px] uppercase tracking-wide text-muted">{label}</div>
      <div className={`text-lg font-semibold ${tone === "red" ? "text-red-600" : ""}`}>{value}</div>
    </div>
  );
}
