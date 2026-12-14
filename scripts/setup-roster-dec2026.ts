// Roster reset to Jeff's active-client list (Joshua, 2026-12-14): 15 clients.
// Adds the columns the HQ tracker needs, takes churned clients off the roster,
// adds the three new ones, and fixes Stripe email mismatches.
// Run: npx tsx --env-file=.env scripts/setup-roster-dec2026.ts
const ref = (process.env.SUPABASE_URL || "").match(/https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!ref || !token) { console.error("Missing SUPABASE_URL or SUPABASE_ACCESS_TOKEN"); process.exit(1); }

const sql = `
alter table public.admin_clients
  add column if not exists off_stripe_amount integer not null default 0,
  add column if not exists last_call_at timestamptz,
  add column if not exists last_call_title text,
  add column if not exists next_call_at timestamptz,
  add column if not exists next_call_title text,
  add column if not exists latest_note text,
  add column if not exists latest_note_at timestamptz;

update public.admin_clients set on_roster = false, status = 'churned', updated_at = now()
 where email in ('karen@sobasparkle.com','josh@eatshires.com','rez@thegoatshake.com','chrisj@jrxbiotech.com',
                 'austin@g7studio.co','james@elixirshots.com','namic@gngr.placeholder','jade@fermenteria.com');

update public.admin_clients set alt_emails = array['alexandra.m.weiss@gmail.com'], updated_at = now() where email = 'ali@nobiggieplease.com';
update public.admin_clients set alt_emails = array['erinaliaga@me.com'], updated_at = now() where email = 'erin@dropsofdough.com';
update public.admin_clients set off_stripe_amount = 2500, updated_at = now() where email = 'alli@supermush.com';
update public.admin_clients set name = 'Nathan Kean', updated_at = now() where email = 'nathan@drinkgoodwolf.com';

insert into public.admin_clients (email, name, business, status, on_roster, product, start_date) values
  ('chris@chialoradaily.com', 'Chris Thuilot', 'Chialora', 'active', true, null, null),
  ('josh@cooljacks.com', 'Joshua Charlip', 'Cool Jacks', 'active', true, 'Premium ice cream sandwiches', null),
  ('kevin@orangetoucan.com', 'Kevin Klock', 'Orange Toucan', 'active', true, null, '2026-12-02')
on conflict (email) do update set on_roster = true, status = 'active', updated_at = now();
`;
(async () => {
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: sql }),
  });
  if (!res.ok) { console.error(`Failed (${res.status}):`, await res.text()); process.exit(1); }
  console.log("roster updated.");
})();
export {};
