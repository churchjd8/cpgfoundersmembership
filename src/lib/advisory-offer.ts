// As of Dec 2026 no advisory price is printed on the public site. Showing
// "starting at $1,997/mo" on /apply, /work-with-jeff and the homepage cut
// applications, so the price now reaches founders in Joshua's reply email
// (routines/application-reply-drafts.md) and on the intro call. VIP is only
// raised by Joshua on the call. The numbers stay here for internal emails.

export const PRIVATE_ADVISORY_PRICE_USD = 1997;
export const VIP_ADVISORY_PRICE_USD = 4997;
export const ADVISORY_MIN_MONTHS = 3;

/** The readiness question on /apply. The value is sent with the application. */
export const READINESS_OPTIONS = [
  { value: "ready", label: "That works for us right now" },
  { value: "soon", label: "Not yet, but likely in the next few months" },
  { value: "session", label: "I’d rather start with a single Strategy Session" },
] as const;
