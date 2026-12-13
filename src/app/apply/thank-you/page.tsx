import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Application Received - Work with Jeff",
  description: "We've received your application. Someone on our team will get back to you shortly.",
  robots: { index: false, follow: false },
};

// No booking link here on purpose (Dec 2026). The applicant hears back by
// email first: Joshua's reply (routines/application-reply-drafts.md) lays out
// the options and pricing, and offers the intro call once they've seen a price.
export default function ApplyThankYouPage() {
  return (
    <section className="py-16 md:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-green-100 text-green-600 mb-6">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Application received.
          </h1>
          <p className="mt-4 text-lg text-muted leading-relaxed">
            Thanks for taking the time. Someone on our team will get back to you shortly by
            email with the next steps.
          </p>
        </div>

        <p className="mt-10 text-center text-sm text-muted">
          Keep an eye on your inbox (and your spam folder, just in case). In the meantime,
          more on how it works is on{" "}
          <Link href="/work-with-jeff" className="text-accent font-semibold hover:underline">
            Work with Jeff
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
