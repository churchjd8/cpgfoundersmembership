import { NextResponse } from "next/server";
import { screenApplication } from "@/lib/application-spam";
import { markApplication, saveApplication } from "@/lib/applications";
import { PRIVATE_ADVISORY_PRICE_USD, READINESS_OPTIONS, VIP_ADVISORY_PRICE_USD } from "@/lib/advisory-offer";
import { STRATEGY_SESSION_PRICE_USD } from "@/lib/strategy-session-offer";

const VIP_DAY_FORM_ID = "2149550479";

// Labels for an optional interest value, for the email and Kajabi custom_20.
// /apply no longer asks the question (one offer, one call), so this only fires
// for older links or a future form that sends it. Prices are internal here.
const INTEREST_LABELS: Record<string, string> = {
  private: `Private Advisory ($${PRIVATE_ADVISORY_PRICE_USD.toLocaleString()}/mo)`,
  vip: `VIP Advisory ($${VIP_ADVISORY_PRICE_USD.toLocaleString()}/mo)`,
  session: `Strategy Session ($${STRATEGY_SESSION_PRICE_USD.toLocaleString()})`,
  unsure: "Not sure, help me choose",
};

const readinessLabel = (value?: string) =>
  READINESS_OPTIONS.find((o) => o.value === value)?.label ?? "";

async function getKajabiToken() {
  const res = await fetch("https://api.kajabi.com/v1/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.KAJABI_API_KEY!,
      client_secret: process.env.KAJABI_API_SECRET!,
      grant_type: "client_credentials",
    }),
  });

  if (!res.ok) throw new Error("Failed to authenticate with Kajabi");
  const data = await res.json();
  return data.access_token as string;
}

async function sendNotificationEmail(fields: {
  firstName: string;
  lastName: string;
  email: string;
  business: string;
  website?: string;
  revenue: string;
  challenge: string;
  breakthrough: string;
  referral?: string;
  interest?: string;
  readiness?: string;
}, spamReasons?: string[]): Promise<boolean> {
  const name = `${fields.firstName} ${fields.lastName} (${fields.business})`;
  const subject = spamReasons
    ? `🚫 Likely spam application: ${name}`
    : `🔥 Work with Jeff Application: ${name}${fields.interest ? ` - ${INTEREST_LABELS[fields.interest] || fields.interest}` : ""}`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      // Verified domain: the resend.dev test sender only delivers to the Resend
      // account owner, so it silently dropped mail to joshua@teamchurch.co.
      from: "CPG Founders Group <notifications@cpgfoundersgroup.com>",
      to: process.env.CONTACT_FORM_NOTIFY_EMAIL!,
      reply_to: fields.email,
      subject,
      html: `
        ${spamReasons ? `<p style="color:#b91c1c;"><strong>Filtered as likely spam</strong> (${spamReasons.join(", ")}). Not added to Kajabi and no reply will be drafted. If this is a real founder, reply to them directly.</p>` : ""}
        <h2>New Work with Jeff Application</h2>
        <p><strong>Name:</strong> ${fields.firstName} ${fields.lastName}</p>
        <p><strong>Email:</strong> ${fields.email}</p>
        <p><strong>Business:</strong> ${fields.business}</p>
        ${fields.website ? `<p><strong>Website:</strong> ${fields.website}</p>` : ""}
        ${fields.interest ? `<p><strong>Interested in:</strong> ${INTEREST_LABELS[fields.interest] || fields.interest}</p>` : ""}
        <p><strong>Revenue:</strong> ${fields.revenue}</p>
        ${fields.readiness ? `<p><strong>On $${PRIVATE_ADVISORY_PRICE_USD.toLocaleString()}/mo:</strong> ${readinessLabel(fields.readiness) || fields.readiness}</p>` : ""}
        <hr>
        <p><strong>Biggest challenge right now:</strong></p>
        <p>${fields.challenge.replace(/\n/g, "<br>")}</p>
        <hr>
        <p><strong>What a breakthrough looks like in 90 days:</strong></p>
        <p>${fields.breakthrough.replace(/\n/g, "<br>")}</p>
        ${fields.referral ? `<hr><p><strong>How they heard about Jeff:</strong> ${fields.referral}</p>` : ""}
        <hr>
        <p style="color:#999;font-size:12px;">Submitted from cpgfoundersgroup.com/apply. No price was shown on the site. They were told someone on the team will email them shortly; the reply draft carries the options, pricing and the intro call link.</p>
      `,
    }),
  });

  if (!res.ok) {
    console.error("Resend error:", (await res.text()).slice(0, 300));
    return false;
  }
  return true;
}

export async function POST(request: Request) {
  // Row id in `advisory_applications`, set as soon as the submission is saved.
  let applicationId: string | null = null;
  try {
    const body = await request.json();
    const { firstName, lastName, email, business, website, revenue, challenge, breakthrough, referral, interest, readiness } = body;

    if (!firstName || !lastName || !email || !business || !revenue || !challenge || !breakthrough) {
      return NextResponse.json(
        { error: "All required fields must be filled out" },
        { status: 400 },
      );
    }

    // Saved first, whatever the screen decides, so nothing downstream (the bot
    // screen, Kajabi, Resend) can make an application disappear.
    const verdict = screenApplication(body);
    applicationId = await saveApplication(body, verdict, request.headers.get("user-agent"));

    // Bots get the same success response so they have nothing to tune against.
    if (verdict.kind === "bot") {
      console.warn(`Dropped bot application from ${email}: ${verdict.reason}`);
      return NextResponse.json({ success: true });
    }

    const fields = { firstName, lastName, email, business, website, revenue, challenge, breakthrough, referral, interest, readiness };

    if (verdict.kind === "likely-spam") {
      console.warn(`Likely spam application from ${email}: ${verdict.reasons.join(", ")}`);
      const emailOk = await sendNotificationEmail(fields, verdict.reasons).catch(() => false);
      await markApplication(applicationId, { email_ok: emailOk });
      return NextResponse.json({ success: true });
    }

    // Submit through the Kajabi "VIP Day Application" form.
    // Kajabi handles contact creation, tagging, and automations.
    // Field mapping. custom_N are Kajabi's site-wide custom field handles, not
    // positions on this form (GET /v1/custom_fields lists them):
    //   name      → First Name
    //   email     → Email
    //   custom_1  → Last Name
    //   custom_2  → Business Name
    //   custom_4  → Revenue (radio buttons)
    //   custom_6  → Business website (if applicable)
    //   custom_16 → How did you hear about Jeff?
    //   custom_17 → What's the biggest thing you need support on right now?
    //   custom_18 → What outcome would make this a complete win?
    //   custom_20 → What are you interested in? (text field, gets the label)
    // A Kajabi outage must not stop the inbox email, so it fails on its own.
    let kajabiOk = false;
    let kajabiError: string | null = null;
    try {
      const accessToken = await getKajabiToken();
      const formRes = await fetch(
        `https://api.kajabi.com/v1/forms/${VIP_DAY_FORM_ID}/submit`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/vnd.api+json",
          },
          body: JSON.stringify({
            data: {
              type: "form_submissions",
              attributes: {
                name: firstName,
                email,
                custom_1: lastName,
                custom_2: business,
                custom_4: revenue,
                custom_6: website || "",
                custom_16: referral || "",
                custom_17: challenge,
                custom_18: breakthrough,
                custom_20: INTEREST_LABELS[interest] || readinessLabel(readiness),
              },
            },
          }),
        },
      );
      kajabiOk = formRes.ok;
      if (!formRes.ok) {
        kajabiError = `Kajabi ${formRes.status}: ${(await formRes.text()).slice(0, 300)}`;
      }
    } catch (err) {
      kajabiError = `Kajabi: ${err instanceof Error ? err.message : String(err)}`;
    }
    if (kajabiError) console.error(kajabiError);

    // Also send notification email to team
    const emailOk = await sendNotificationEmail(fields).catch((err) => {
      console.error("Notification email threw:", err);
      return false;
    });

    const problems = [kajabiError, emailOk ? null : "Notification email failed"].filter(Boolean);
    await markApplication(applicationId, {
      kajabi_ok: kajabiOk,
      email_ok: emailOk,
      error: problems.length ? problems.join(" | ") : null,
    });

    // The application is on record as long as it was saved or emailed.
    if (!applicationId && !emailOk) {
      return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("VIP Day application error:", err);
    const message = err instanceof Error ? err.message : "Something went wrong";
    await markApplication(applicationId, { error: message.slice(0, 500) });
    return NextResponse.json(
      { error: "Something went wrong", detail: message },
      { status: 500 },
    );
  }
}
