import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { FOUNDER_OFFER_COOKIE, readFounderOfferToken } from "@/lib/founder-offer";
import { FounderOfferSections } from "./offer-sections";

export const metadata: Metadata = {
  title: "MBA for CPG - Founder Price",
  robots: { index: false, follow: false },
};

export default async function FounderOfferPage() {
  const offer = readFounderOfferToken((await cookies()).get(FOUNDER_OFFER_COOKIE)?.value);
  // No window yet: start one, then come straight back here.
  if (!offer) redirect("/api/founder-offer/start");

  return <FounderOfferSections offer={offer} />;
}
