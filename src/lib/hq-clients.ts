// The HQ client tracker: the curated roster (admin_clients.on_roster) joined to
// live Stripe billing, plus the fields the morning agent keeps fresh from
// Jeff's calendar, Granola and inbox: last call, next call, latest note.
import { getRoster, type RosterRow } from "@/lib/admin-data";
import { getSupabaseAdmin } from "@/lib/supabase";

export type HqClient = RosterRow & {
  offStripe: number; // monthly amount paid outside Stripe
  feeUntil: string | null; // set when the fee is a temporary rate that ends on this date
  monthly: number; // what this client pays per month, Stripe or not
  billing: "paying" | "past_due" | "not_billing";
  lastCallAt: string | null;
  lastCallTitle: string | null;
  nextCallAt: string | null;
  nextCallTitle: string | null;
  latestNote: string | null;
  latestNoteAt: string | null;
};

type Extra = {
  email: string;
  off_stripe_amount: number | null;
  fee_override: number | null;
  fee_override_until: string | null;
  last_call_at: string | null;
  last_call_title: string | null;
  next_call_at: string | null;
  next_call_title: string | null;
  latest_note: string | null;
  latest_note_at: string | null;
};

export const HQ_CLIENT_FIELDS = [
  "last_call_at",
  "last_call_title",
  "next_call_at",
  "next_call_title",
  "latest_note",
] as const;

export async function getHqClients(): Promise<HqClient[]> {
  const supabase = getSupabaseAdmin();
  const [roster, extraRes] = await Promise.all([
    getRoster(),
    supabase
      ? supabase
          .from("admin_clients")
          .select("email,off_stripe_amount,fee_override,fee_override_until,last_call_at,last_call_title,next_call_at,next_call_title,latest_note,latest_note_at")
      : Promise.resolve({ data: [] }),
  ]);
  const extra = new Map<string, Extra>();
  for (const e of ((extraRes as { data: Extra[] | null }).data || [])) extra.set(e.email.toLowerCase(), e);

  const now = Date.now();
  const rows = roster.map((r): HqClient => {
    const x = extra.get(r.email.toLowerCase());
    const offStripe = x?.off_stripe_amount || 0;
    const live = r.stripeStatus === "active" || r.stripeStatus === "trialing";
    const pastDue = r.stripeStatus === "past_due" || r.stripeStatus === "unpaid";
    // A temporary agreed rate (e.g. a Stripe schedule that steps a price up for a
    // few months) wins over the subscription's current price until it expires.
    const override =
      x?.fee_override && (!x.fee_override_until || new Date(`${x.fee_override_until}T23:59:59Z`).getTime() > now)
        ? x.fee_override
        : null;
    const stripeMonthly =
      override ?? (live || pastDue ? (r.interval === "year" ? r.amount / 12 : r.amount) || 0 : 0);
    // A next call that has already happened is stale until the agent refreshes it.
    const nextOk = x?.next_call_at && new Date(x.next_call_at).getTime() > now;
    return {
      ...r,
      offStripe,
      feeUntil: override ? x?.fee_override_until ?? null : null,
      monthly: stripeMonthly + offStripe,
      billing: pastDue ? "past_due" : live || offStripe > 0 ? "paying" : "not_billing",
      lastCallAt: x?.last_call_at ?? null,
      lastCallTitle: x?.last_call_title ?? null,
      nextCallAt: nextOk ? x!.next_call_at : r.nextCall,
      nextCallTitle: nextOk ? x!.next_call_title : r.nextCall ? "1:1 (booked on the site)" : null,
      latestNote: x?.latest_note ?? null,
      latestNoteAt: x?.latest_note_at ?? null,
    };
  });
  return rows.sort((a, b) => (a.business || a.name).localeCompare(b.business || b.name));
}
