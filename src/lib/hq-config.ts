// Jeff's HQ dashboard: the goal areas and report links shown on /hq.
// Joshua edits this file to update statuses and add new reports.
// Goal areas mirror the Jeff x Joshua agenda (Dec 2, 2026).

export const COACHING_CLIENT_GOAL = 20; // Dec 2026: 15 active, going to 20

export type GoalArea = {
  area: string;
  goal: string;
  status: string; // one line: where it stands
  asOf: string; // when the status line was last updated
  links?: { label: string; href: string }[];
};

export const GOAL_AREAS: GoalArea[] = [
  {
    area: "Book: The Cold-Pressed Truth",
    goal: "500 copies + 50 reviews in month one, then the Christmas gift push",
    status: "Launched Nov 17. Christmas push running, free plus shipping funnel built.",
    asOf: "Dec 14",
    links: [
      { label: "Launch gameplan", href: "/cpt-launch-plan" },
      { label: "Review ask + gift push", href: "https://claude.ai/artifact/456F3xiKknPePDA9sfYKWw" },
    ],
  },
  {
    area: "MBA for CPG bootcamp funnel",
    goal: "Opt-in, training, $497 founder offer, 7 follow-up emails",
    status: "Funnel is built. Waiting on the recorded training before ads go live.",
    asOf: "Dec 2",
    links: [{ label: "Opt-in page", href: "/free-training" }],
  },
  {
    area: "LinkedIn",
    goal: "11,119 to 12,500 followers, founders first, 4 posts a week",
    status: "Performance review and profile suggestions are ready to read.",
    asOf: "Dec 2",
    links: [{ label: "LinkedIn Review", href: "https://claude.ai/artifact/SQzqvQMajC8gFz4Em9x68D" }],
  },
  {
    area: "Babu",
    goal: "Go / no-go call on Jan 15",
    status: "$453/mo revenue (4 base + 3 pro). New site + $1.5K ad test proposed.",
    asOf: "Dec 2",
    links: [
      { label: "MRR Review", href: "https://claude.ai/artifact/MnxzQu67hQmmGSYbifZwmA" },
      { label: "Repositioning brief", href: "https://claude.ai/artifact/AY1UJi2cZVqfvKU2eSZiEk" },
      { label: "New site", href: "/new-babu" },
    ],
  },
  {
    area: "Board seats",
    goal: "Land board roles through warm LinkedIn asks",
    status: "Profiles live on two platforms. Wave 1 outreach list is drafted.",
    asOf: "Dec 2",
    links: [{ label: "Wave 1 outreach", href: "https://claude.ai/artifact/W317ibNxpB9WudUS2aDLTL" }],
  },
  {
    area: "Blog",
    goal: "Go deeper on retailer and channel playbooks",
    status: "176 posts live. Retailer and channel playbooks are what win.",
    asOf: "Dec 2",
    links: [{ label: "Blog stats", href: "https://claude.ai/artifact/86WbsZiEfVuvByHHdjdwMu" }],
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
