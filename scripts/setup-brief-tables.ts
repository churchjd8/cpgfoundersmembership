// One-time: tables for the daily pre-call brief + Jeff's HQ dashboard.
// Run: npx tsx --env-file=.env scripts/setup-brief-tables.ts
const ref = (process.env.SUPABASE_URL || "").match(/https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!ref || !token) {
  console.error("Missing SUPABASE_URL or SUPABASE_ACCESS_TOKEN in .env");
  process.exit(1);
}

const sql = `
-- Every Granola note Jeff records (not just client-routed ones), indexed by the
-- emails on the meeting so the daily brief can find "the last time we met".
create table if not exists public.granola_notes (
  id text primary key,
  title text,
  meeting_date timestamptz,
  emails text[] not null default '{}',
  attendees text[] not null default '{}',
  summary text,
  web_url text,
  note_created_at timestamptz,
  synced_at timestamptz not null default now()
);
create index if not exists granola_notes_date_idx on public.granola_notes (meeting_date desc);
create index if not exists granola_notes_emails_idx on public.granola_notes using gin (emails);

-- One row per day: the pre-call brief the morning agent writes.
create table if not exists public.daily_briefs (
  brief_date date primary key,
  payload jsonb not null,
  sent_at timestamptz,
  sent_to text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- Shared checklist on Jeff's HQ dashboard. owner = who the item is waiting on.
create table if not exists public.hq_items (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  owner text not null default 'jeff',
  link text,
  done boolean not null default false,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.hq_items enable row level security;

alter table public.granola_notes enable row level security;
alter table public.daily_briefs enable row level security;
`;

async function main() {
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: sql }),
  });
  if (!res.ok) {
    console.error(`Failed (${res.status}):`, await res.text());
    process.exit(1);
  }
  console.log("granola_notes + daily_briefs + hq_items are ready.");
}
main();
export {};
