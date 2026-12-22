// Jeff's HQ dashboard: marketing cards, initiatives and report links shown on /hq.
// Joshua edits this file to update statuses and add new links.

export const COACHING_CLIENT_GOAL = 20; // Dec 2026: 15 active, going to 20

export type HqLink = { label: string; href: string };

/** MARKETING: one card per audience number. `metric` matches hq_metrics.metric. */
export type MarketingCard = {
  metric: "books" | "linkedin" | "email" | "whatsapp";
  title: string;
  unit: string;
  goal?: number;
  source: string; // where the number comes from, shown small under the chart
  links: HqLink[];
};

export const MARKETING: MarketingCard[] = [
  {
    metric: "books",
    title: "Book sales",
    unit: "copies sold since launch",
    source: "Amazon KDP, lifetime processed orders, ebook and print. Updated weekly.",
    links: [{ label: "Amazon page", href: "https://www.amazon.com/dp/B0HM123G9W" }],
  },
  {
    metric: "linkedin",
    title: "LinkedIn",
    unit: "followers",
    goal: 12500,
    source: "From Jeff's LinkedIn profile. Updated when Joshua runs the LinkedIn review.",
    links: [{ label: "LinkedIn review", href: "https://claude.ai/artifact/SQzqvQMajC8gFz4Em9x68D" }],
  },
  {
    metric: "email",
    title: "Email",
    unit: "subscribers",
    source: "Kajabi subscribed contacts. Updates itself every morning.",
    links: [{ label: "Blog stats", href: "https://claude.ai/artifact/86WbsZiEfVuvByHHdjdwMu" }],
  },
  {
    metric: "whatsapp",
    title: "WhatsApp",
    unit: "founders in the group",
    source: "WhatsApp has no way to read this automatically. Type the new count in when it changes.",
    links: [{ label: "Join page", href: "/founders-only" }],
  },
];

/** What Joshua is working on right now. Shown as bullets above the initiatives. */
export const KEY_FOCUS: string[] = [
  "Send the blunt post for one-on-one work",
  "Build a Grok bot for VC outreach",
  "Send the price increase notice to clients",
  "Free plus shipping funnel",
];

export type Initiative = {
  name: string;
  status: string; // one line: where it stands
  next: string; // the next step, and whose it is
  asOf: string;
  links: HqLink[];
};

export const INITIATIVES: Initiative[] = [
  {
    name: "VC and funded-founder outreach",
    status: "Plan is written and the Wave 1 emails are drafted. Goal: 3 funded founders into coaching.",
    next: "Jeff reviews Wave 1, then it goes out.",
    asOf: "Dec 8",
    links: [
      { label: "Outbound plan", href: "https://claude.ai/artifact/VW9a1eF3LFD8Viu28D6s4C" },
      { label: "Wave 1 emails", href: "https://claude.ai/artifact/XhLFbcjPZbaZ1QWDeMcnyw" },
      { label: "Strategy: VCs + funded founders", href: "https://claude.ai/artifact/A5HjUGxhbNCowprPbiETUG" },
    ],
  },
  {
    name: "Free plus shipping book funnel",
    status: "Pages are live as a walkthrough with three upsells: MBA for CPG, Babu AI Pro and the Fundraising Kit. It does not take payment yet.",
    next: "Jake Kelfer reviews the offers, then Joshua connects Stripe to go live.",
    asOf: "Dec 22",
    links: [
      { label: "Funnel", href: "https://thecoldpressedtruth.com/free/" },
      { label: "Book launch gameplan", href: "/cpt-launch-plan" },
      { label: "Review ask + gift push", href: "https://claude.ai/artifact/456F3xiKknPePDA9sfYKWw" },
    ],
  },
  {
    name: "MBA for CPG Bootcamp",
    status: "Funnel is built: opt-in, training page with the $497 founder offer, 7 follow-up emails. Script and slides are ready.",
    next: "Jeff records the training from the script and slides below (about 48 minutes, 39 slides). Then Joshua turns the ads on.",
    asOf: "Dec 14",
    links: [
      { label: "Opt-in page", href: "/free-training" },
      { label: "Training + offer page", href: "/free-training/watch" },
      { label: "Recording script (Word)", href: "/hq/file/mba-webinar-script" },
      { label: "Slides (PowerPoint)", href: "/hq/file/mba-webinar-slides" },
    ],
  },
  {
    name: "Board seats",
    status: "Profiles are live on two platforms. Wave 1 outreach list is drafted.",
    next: "Jeff sends the LinkedIn asks.",
    asOf: "Dec 2",
    links: [{ label: "Wave 1 outreach", href: "https://claude.ai/artifact/W317ibNxpB9WudUS2aDLTL" }],
  },
  {
    name: "Babu",
    status: "$453 a month in revenue. New site and a $1.5K ad test proposed.",
    next: "Go or no-go call on Jan 15.",
    asOf: "Dec 2",
    links: [
      { label: "MRR review", href: "https://claude.ai/artifact/MnxzQu67hQmmGSYbifZwmA" },
      { label: "Repositioning brief", href: "https://claude.ai/artifact/AY1UJi2cZVqfvKU2eSZiEk" },
      { label: "New site", href: "/new-babu" },
    ],
  },
];

export type ReportLink = { title: string; note: string; href: string };

export const REPORTS: ReportLink[] = [
  { title: "Babu MRR Review", note: "Revenue, plans, churn", href: "https://claude.ai/artifact/MnxzQu67hQmmGSYbifZwmA" },
  { title: "LinkedIn Review", note: "What is working, profile fixes", href: "https://claude.ai/artifact/SQzqvQMajC8gFz4Em9x68D" },
  { title: "Blog Stats and Recommendations", note: "176 posts, what to write next", href: "https://claude.ai/artifact/86WbsZiEfVuvByHHdjdwMu" },
  { title: "Dec 2 Meeting Agenda", note: "Our working agenda and decisions", href: "https://claude.ai/artifact/S4msvr76hEifk55ZyophAz" },
  { title: "Budget model", note: "P&L, clients, costs", href: "/jeff-budget" },
  { title: "Book launch gameplan", note: "Cold-Pressed Truth", href: "/cpt-launch-plan" },
];

export const QUICK_LINKS: ReportLink[] = [
  {
    title: "Current client roster (Excel)",
    note: "Jeff's master list in Dropbox",
    href: "https://www.dropbox.com/scl/fi/1g6i5ow2iasc8hk1t0wxv/current-client-roster.xlsx?rlkey=xtuqbr8kkbprj40ekv7bznkrf&st=0p5y7k3s&dl=0",
  },
  { title: "Client command center", note: "Roster, payments, call notes", href: "/admin" },
  { title: "Applications", note: "Who applied to work with you", href: "/admin/applications" },
  { title: "Client billing board", note: "Who is paying what", href: "/clients" },
];
