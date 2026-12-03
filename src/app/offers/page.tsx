import type { Metadata } from "next";
import { PRIVATE_ADVISORY_PRICE_USD, VIP_ADVISORY_PRICE_USD, ADVISORY_MIN_MONTHS } from "@/lib/advisory-offer";
import Link from "next/link";
import Image from "next/image";
import { HomeFooter } from "../new-homepage/home";
import { TestimonialCarousel } from "../workwithjeff-2/testimonial-carousel";
import home from "../new-homepage/page.module.css";
import styles from "./page.module.css";
import { BOOKING_URL } from "../intensive/booking-embed";
import {
  STRATEGY_SESSION_CREDIT_DAYS,
  STRATEGY_SESSION_PRICE_USD,
} from "@/lib/strategy-session-offer";

// Step 2 of the work-with-Jeff funnel: /apply (form) → this page (sent by hand
// in Joshua's response email) → the intro call booking. Unlisted rather than
// gated — not linked from nav or the footer and noindexed — so the link itself
// is the invitation, and the page can talk about capacity and pricing frankly.
// Keep these invitation-only offers aligned with Joshua’s response email.
// /intensive redirects here; public pages lead with the application.

export const metadata: Metadata = {
  title: "Working with Jeff Church - The 3-Month Intensive",
  description:
    "Two ways to work with Jeff Church over three months. The full breakdown of what's included, what it costs, and what happens after.",
  robots: { index: false, follow: false },
};

// The hero scrolls to the booking section; the calendar opens in a new tab.
const bookingAnchor = "#book";
const sessionPrice = `$${STRATEGY_SESSION_PRICE_USD.toLocaleString()}`;
const sessionPoints = [
  "Short intake first, so Jeff arrives knowing your business and your question",
  "90 minutes with Jeff, and you leave with a clear next move",
  "MBA for CPG included, lifetime access",
  `Start an intensive within ${STRATEGY_SESSION_CREDIT_DAYS} days and the full ${sessionPrice} is credited`,
];

const usd = (amount: number) => `$${amount.toLocaleString("en-US")}`;

const tiers = [
  {
    name: "3-Month Intensive",
    price: usd(PRIVATE_ADVISORY_PRICE_USD),
    total: `${usd(PRIVATE_ADVISORY_PRICE_USD * ADVISORY_MIN_MONTHS)} total for the first ${ADVISORY_MIN_MONTHS} months, billed monthly`,
    blurb:
      "For founders who want senior strategic guidance and a clear plan without needing Jeff in the weeds every week.",
    flagship: false,
    points: [
      {
        title: "2-hour 1:1 strategy deep dive to start",
        body: "Under NDA, with pre-work and Jeff’s own research done first. You leave with a growth strategy and a 6-month action plan.",
      },
      {
        title: "Monthly 60-minute 1:1 with Jeff",
        body: "Work the plan and make the calls in real time.",
      },
      {
        title: "Email and async support in between",
        body: "Gut-checks on a retailer ask, eyes on your model or deck.",
      },
    ],
  },
  {
    name: "3-Month VIP Intensive",
    price: usd(VIP_ADVISORY_PRICE_USD),
    total: `${usd(VIP_ADVISORY_PRICE_USD * ADVISORY_MIN_MONTHS)} total for the first ${ADVISORY_MIN_MONTHS} months, billed monthly`,
    blurb:
      "For founders who want Jeff close, with more face time and a deeper, hands-on kickoff.",
    flagship: true,
    points: [
      {
        title: "Half-day VIP strategy deep dive to start",
        body: "Under NDA. You build the roadmap across every function of the business in one sitting instead of over three months.",
      },
      {
        title: "Bi-weekly 60-minute 1:1s with Jeff",
        body: "Double the direct time, which matters when you're working resets, raises, or distributor conversations.",
      },
      {
        title: "Priority email and async support between calls",
        body: "You go to the front of the line.",
      },
    ],
  },
];

const included = [
  {
    title: "Babu Pro",
    tag: "$200/mo value",
    body: "Unlimited use of our AI CPG advisor, trained on Jeff's 35+ years in the industry.",
  },
  {
    title: "MBA for CPG modules",
    body: "Video trainings on marketing, sales, manufacturing, team and fundraising, plus the financial models, tools, templates and white papers behind each one.",
  },
  {
    title: "Warm industry introductions",
    body: "Brokers, buyers, distributors, suppliers, co-mans and investors, where appropriate. Jeff is one degree from most of the space.",
  },
  {
    title: "Monthly speaker series",
    body: "Fireside chats and Q&A with industry legends, including founders from brands like Poppi and Zico.",
  },
  {
    title: "Retailer and investor pitch slams",
    body: "Pitch in front of real retailers and angel investors, get live feedback, compete for a cash prize.",
  },
  {
    title: "Founder community",
    body: "Other operators going through the same thing alongside you, not a forum full of strangers.",
  },
];

const phases = [
  ["Before we begin", "Get clear on the business", "Complete the pre-work and share your materials under NDA. Jeff prepares before your first working session."],
  ["Your kickoff", "Build the roadmap", "Work through the business together and set a growth strategy, priorities, and a six-month action plan."],
  ["The next three months", "Work the plan with Jeff", "Use your 1:1s and between-call support to make decisions, review progress, and adjust as you go."],
];

export default function IntensivePage() {
  return <div className={`${home.home} ${styles.page}`}>
    <section className={styles.hero} aria-labelledby="intensive-title"><div className={styles.inner}>
      <div className={styles.heroGrid}>
        <div><p className={styles.eyebrow}>Private advisory · By invitation</p>
          <h1 id="intensive-title">Three months.<br/>A clear plan.<br/><em>Jeff in your corner.</em></h1>
          <p className={styles.intro}>A focused engagement to work through your biggest decisions, build the roadmap, and keep moving while you execute.</p>
          <div className={styles.actions}><a href={bookingAnchor} className={styles.goldButton}>Book your intro call</a><a href="#compare" className={styles.quietLink}>Explore the two options</a></div>
          <p className={styles.heroNote}>Two levels of support. Both directly with Jeff.</p>
        </div>
        <div className={styles.portrait}><Image src="/images/jeff-teaching.webp" alt="Jeff Church teaching CPG founders" fill sizes="(max-width: 760px) 100vw, 480px" priority/><div className={styles.caption}><strong>Jeff Church</strong><span>Suja co-founder · 8x founder &amp; CEO</span></div></div>
      </div>
    </div></section>

    <section id="compare" className={styles.band} aria-labelledby="options-title"><div className={styles.inner}>
      <div className={styles.headingRow}><div><p className={styles.eyebrow}>Choose your level of support</p><h2 id="options-title">The same commitment.<br/>More time when you need it.</h2></div><p>The difference is the kickoff, the cadence of your 1:1s, and the level of between-call support.</p></div>
      <div className={styles.tiers}>{tiers.map((tier) => <article key={tier.name} className={`${styles.tier} ${tier.flagship ? styles.vip : ""}`}>
        <p className={styles.eyebrow}>{tier.flagship ? "Closer support · Every other week" : "Focused support · Monthly"}</p><h3>{tier.name}</h3><p className={styles.tierIntro}>{tier.blurb}</p>
        <div className={styles.price}><strong>{tier.price}</strong><span>/month</span></div><p className={styles.total}>{tier.total}. Month to month after that.</p>
        <ul className={styles.points}>{tier.points.map(point => <li key={point.title}><span className={styles.check} aria-hidden="true"/><div><h4>{point.title}</h4><p>{point.body}</p></div></li>)}</ul>
        <div className={styles.tierBottom}><p>Includes every resource and benefit below. You can upgrade for more of Jeff’s time at any point.</p><a href={bookingAnchor} className={styles.button}>Discuss {tier.flagship ? "VIP" : "the intensive"} with Joshua</a></div>
      </article>)}</div>
    </div></section>

    <section className={`${styles.band} ${styles.white}`} aria-labelledby="included-title"><div className={styles.inner}>
      <div className={styles.heading}><p className={styles.eyebrow}>Included in both</p><h2 id="included-title">Direct support, backed by the full playbook.</h2><p>Your time with Jeff is the core of the engagement. These resources help you and your team put the plan to work.</p></div>
      <div className={styles.grid3}>{included.map(item => <article key={item.title} className={styles.resource}><span className={styles.check} aria-hidden="true"/><div><h3>{item.title}</h3><p>{item.body}</p></div></article>)}</div>
    </div></section>

    <section className={styles.band} aria-labelledby="process-title"><div className={styles.inner}>
      <div className={styles.heading}><p className={styles.eyebrow}>How it works</p><h2 id="process-title">From the first deep dive to the next decision.</h2></div>
      <ol className={styles.steps}>{phases.map(([when,title,body]) => <li key={title}><p className={styles.eyebrow}>{when}</p><h3>{title}</h3><p>{body}</p></li>)}</ol>
      <div className={styles.after}><h3>After the first three months</h3><p>Both plans become month to month after the first three months. You can upgrade for more of Jeff’s time at any point, including during your initial engagement. After the first three months, continue at the level of support that fits your business or cancel anytime.</p></div>
    </div></section>

    <section className={`${styles.band} ${styles.white}`} aria-labelledby="proof-title"><div className={styles.inner}>
      <div className={styles.headingRow}><div><p className={styles.eyebrow}>Founders on working with Jeff</p><h2 id="proof-title">Experience that makes a difference.</h2></div><Link href="/results" className={styles.textLink}>More founder stories</Link></div>
      <TestimonialCarousel/><p className={styles.note}>Individual experiences from work with Jeff. Engagements and results vary.</p>
    </div></section>

    <section id="guarantee" className={styles.band} aria-labelledby="guarantee-title"><div className={styles.inner}><div className={styles.guarantee}>
      <div><p className={styles.eyebrow}>The guarantee</p><h2 id="guarantee-title">A commitment on both sides.</h2><p>If you don’t see a tangible return in three months, Jeff keeps working with you at no cost until you do, or refunds your initial engagement in full.</p></div>
      <div className={styles.terms}><h3>What we ask of you</h3><ul><li><strong>Show up prepared.</strong> Attend your calls and complete the pre-work.</li><li><strong>Work the strategy.</strong> Jeff builds the plan with you; you and your team put it into action.</li></ul><p>Joshua walks you through the written terms before you commit.</p></div>
    </div></div></section>

    <section id="book" className={styles.band} aria-labelledby="call-title"><div className={`${styles.inner} ${styles.call}`}>
      <div className={styles.callPhoto}><Image src="/images/joshua-call.webp" alt="Joshua Church" fill sizes="(max-width: 640px) 100vw, 300px"/></div>
      <div><p className={styles.eyebrow}>Your next step</p><h2 id="call-title">Talk it through with Joshua.</h2><p className={styles.callIntro}>We’ll cover where your business is, what you’re trying to solve, and which level of support makes sense. If it isn’t a fit, we’ll tell you that too.</p><p className={styles.note}>Your intro call is with Joshua from Jeff’s team. Your working sessions are with Jeff.</p><a href={BOOKING_URL} target="_blank" rel="noopener noreferrer" className={styles.button}>Pick a time for your intro call</a><p className={styles.note}>Opens the booking calendar in a new tab.</p></div>
    </div></section>

    <section id="session" className={`${styles.band} ${styles.session}`} aria-labelledby="session-title"><div className={`${styles.inner} ${styles.sessionGrid}`}>
      <div><p className={styles.eyebrow}>Not ready for three months?</p><h2 id="session-title">One decision. 90 minutes.<br/>A clear next move.</h2><p className={styles.callIntro}>A Strategy Session is 1:1 with Jeff, focused on the question in front of you.</p><ul className={styles.sessionPoints}>{sessionPoints.map(point => <li key={point}>{point}</li>)}</ul></div>
      <div className={styles.sessionOffer}><h3>Strategy Session</h3><div className={styles.price}><strong>{sessionPrice}</strong><span>one time</span></div><p>After purchase, complete your intake. The team emails Jeff’s calendar within one business day.</p><form action="/api/strategy-session-checkout" method="POST"><button type="submit" className={styles.button}>Book a Strategy Session</button></form></div>
    </div></section>
    <div className={`${styles.inner} ${styles.alternatives}`}><p>Prefer to start on your own?</p><Link href="/mba-for-cpg">Explore MBA for CPG</Link><Link href="/resources">Browse free resources</Link></div>
    <HomeFooter/>
  </div>;
}
