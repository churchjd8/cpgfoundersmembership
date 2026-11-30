import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { FounderOfferSections } from "@/app/mba-for-cpg/founder-offer/offer-sections";
import {
  FOUNDER_OFFER_COOKIE,
  TRAINING_SUBTITLE,
  TRAINING_TITLE,
  readFounderOfferToken,
} from "@/lib/founder-offer";

export const metadata: Metadata = {
  title: `${TRAINING_TITLE} - Watch the Training`,
  robots: { index: false, follow: false },
};

// One page: the recording on top, the founder-offer sales page right below it.
export default async function FreeTrainingWatchPage({
  searchParams,
}: {
  searchParams: Promise<{ started?: string }>;
}) {
  const videoUrl = process.env.NEXT_PUBLIC_FREE_TRAINING_VIDEO_EMBED_URL;
  const stored = readFounderOfferToken((await cookies()).get(FOUNDER_OFFER_COOKIE)?.value);
  // No window yet (the email was opened on another device than the one they
  // registered on): start one, then come straight back here. If we are already
  // back from that and there is still no cookie (cookies blocked), show the
  // page at the regular price instead of redirecting forever.
  if (!stored && !(await searchParams).started) redirect("/api/founder-offer/start?next=watch");
  const offer = stored ?? { active: false, expiresAt: 0 };

  return (
    <>
      <section id="training" className="bg-foreground text-white">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 md:py-14 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Free training with Jeff Church</p>
          <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{TRAINING_TITLE}</h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-white/65">{TRAINING_SUBTITLE}</p>

          <div className="mt-8 overflow-hidden rounded-2xl border border-white/15 bg-ridge shadow-2xl">
            <div className="aspect-video">
              {videoUrl ? (
                <iframe
                  src={videoUrl}
                  title={TRAINING_TITLE}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
                  <p className="text-xl font-bold">The training is being recorded.</p>
                  <p className="mt-2 max-w-md text-sm text-white/65">
                    You&rsquo;re registered. We&rsquo;ll email you the moment it&rsquo;s ready to watch.
                  </p>
                </div>
              )}
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-white/55">
              About 45 minutes. Grab a notebook. We also emailed you this link so you can come back to it.
            </p>
            <a href="#founder-offer" className="shrink-0 text-sm font-bold text-gold underline-offset-4 hover:underline">
              The MBA for CPG founder offer is below <span aria-hidden="true">&darr;</span>
            </a>
          </div>
        </div>
      </section>

      <FounderOfferSections offer={offer} embedded />
    </>
  );
}
