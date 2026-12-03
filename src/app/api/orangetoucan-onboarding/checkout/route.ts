import { NextResponse } from "next/server";
import Stripe from "stripe";
import { AGREEMENT_VERSION, ENGAGEMENT } from "@/lib/orangetoucan-agreement";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "https://cpgfoundersgroup.com";

// Creates a Stripe Checkout Session for Orange Toucan's advisory engagement:
// a $2,000/mo subscription. Monthly only, no pay-in-full option. The price is
// created inline so no dashboard setup is required. The 3-month commitment is
// recorded as metadata for follow-up. After the Initial Term the engagement
// continues month to month at $2,000/mo for the same deliverables unless Kevin
// and Jeff agree to adjust it, so the subscription simply keeps running until
// changed or cancelled.
export async function POST(request: Request) {
  try {
    const { email, fullName } = await request.json().catch(() => ({}));
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

    const sharedMetadata = {
      client: ENGAGEMENT.clientName,
      business: ENGAGEMENT.business,
      agreement_version: AGREEMENT_VERSION,
    };

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      ...(email ? { customer_email: email } : {}),
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: ENGAGEMENT.initialFeeUsd * 100,
            recurring: { interval: "month" },
            product_data: {
              name: "Jeff Church Advisory — 3-Month Private Advisory",
              description: `$${ENGAGEMENT.initialFeeUsd}/mo with a ${ENGAGEMENT.initialMonths}-month commitment ($${ENGAGEMENT.totalInitialUsd} total), then month to month at $${ENGAGEMENT.ongoingFeeUsd}/mo for the same deliverables, or adjusted by mutual agreement.`,
            },
          },
        },
      ],
      subscription_data: {
        description: `${ENGAGEMENT.business} — Advisory`,
        metadata: {
          ...sharedMetadata,
          signer: fullName || ENGAGEMENT.contacts,
          commitment_months: String(ENGAGEMENT.initialMonths),
          initial_total: `$${ENGAGEMENT.totalInitialUsd}`,
          rate_type: "3-Month Private Advisory ($2,000/mo tier)",
          rate_after_commitment: `month to month at $${ENGAGEMENT.ongoingFeeUsd}/mo for same deliverables, or adjusted up/down by mutual agreement`,
          roi_guarantee: "yes",
          plan: "monthly",
        },
      },
      metadata: sharedMetadata,
      allow_promotion_codes: false,
      billing_address_collection: "auto",
      success_url: `${SITE_URL}/orangetoucan-onboarding/complete?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${SITE_URL}/orangetoucan-onboarding`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Orange Toucan onboarding checkout error:", err);
    return NextResponse.json(
      { error: "Could not start checkout. Please try again." },
      { status: 500 },
    );
  }
}
