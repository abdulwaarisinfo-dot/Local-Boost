import type { Metadata } from "next";
import Link from "next/link";
import { BRAND_NAME, CONTACT_EMAIL, SITE_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: `Terms of Use — ${BRAND_NAME}`,
  alternates: { canonical: `${SITE_URL}/terms` },
};

const LAST_UPDATED = "December 2024";

export default function TermsPage() {
  return (
    <main className="max-w-2xl mx-auto px-4 py-12">
      {/* Draft banner */}
      <div
        role="note"
        className="bg-amber-50 border border-amber-300 rounded-xl px-5 py-3 mb-8 text-sm text-amber-800 font-medium"
      >
        Draft — pending legal review. These terms describe current app behaviour but
        have not yet been reviewed by a solicitor.
      </div>

      <h1 className="text-3xl font-bold text-gray-900 mb-2">Terms of Use</h1>
      <p className="text-sm text-gray-600 mb-10">Last updated: {LAST_UPDATED}</p>

      <div className="prose prose-gray max-w-none space-y-8 text-sm leading-relaxed text-gray-700">
        <section aria-labelledby="terms-acceptance">
          <h2 id="terms-acceptance" className="text-lg font-semibold text-gray-900 mb-3">
            1. Acceptance
          </h2>
          <p>
            By creating an account or using {BRAND_NAME}, you agree to these Terms of Use.
            If you do not agree, do not use the service.
          </p>
        </section>

        <section aria-labelledby="terms-service">
          <h2 id="terms-service" className="text-lg font-semibold text-gray-900 mb-3">
            2. The service
          </h2>
          <p>
            {BRAND_NAME} lets you create a short review link and QR card pointing to your
            Google Business Profile, log customer reviews, and generate AI-drafted replies
            that you edit and post yourself. The service is provided &ldquo;as is&rdquo;.
          </p>
        </section>

        <section aria-labelledby="terms-fair-use">
          <h2 id="terms-fair-use" className="text-lg font-semibold text-gray-900 mb-3">
            3. Fair use of review links
          </h2>
          <p>
            You must send every customer to the same review link. You may not:
          </p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li>Filter or route customers based on their expected rating (review gating).</li>
            <li>Offer rewards, discounts, or incentives in exchange for reviews.</li>
            <li>Post or generate fake reviews, or reviews written by AI without
              customer input.</li>
            <li>Use the service in a way that violates Google&apos;s review policies.</li>
          </ul>
        </section>

        <section aria-labelledby="terms-ai">
          <h2 id="terms-ai" className="text-lg font-semibold text-gray-900 mb-3">
            4. AI reply drafts
          </h2>
          <p>
            AI reply drafts are suggestions only. You are responsible for the content of
            any reply you post on Google. Do not post a draft without reading and editing it.
            The AI may make errors or suggest responses that are not appropriate for your
            situation.
          </p>
        </section>

        <section aria-labelledby="terms-account">
          <h2 id="terms-account" className="text-lg font-semibold text-gray-900 mb-3">
            5. Account security
          </h2>
          <p>
            You are responsible for keeping your password confidential. Use a unique
            password of at least 10 characters. We will never ask for your password by
            email.
          </p>
        </section>

        <section aria-labelledby="terms-data">
          <h2 id="terms-data" className="text-lg font-semibold text-gray-900 mb-3">
            6. Your data
          </h2>
          <p>
            You own the data you enter. We will not sell it or share it with third parties
            except as described in our{" "}
            <Link href="/privacy" className="text-brand-600 underline">
              Privacy Policy
            </Link>
            . You can request deletion at any time.
          </p>
        </section>

        <section aria-labelledby="terms-availability">
          <h2 id="terms-availability" className="text-lg font-semibold text-gray-900 mb-3">
            7. Availability
          </h2>
          <p>
            We do not guarantee uninterrupted availability. Features may change or be
            removed. We will give reasonable notice of significant changes.
          </p>
        </section>

        <section aria-labelledby="terms-liability">
          <h2 id="terms-liability" className="text-lg font-semibold text-gray-900 mb-3">
            8. Liability
          </h2>
          <p>
            To the maximum extent permitted by law, {BRAND_NAME} is not liable for any
            indirect, incidental, or consequential damages arising from your use of the
            service, including any reliance on AI-generated draft replies.
          </p>
        </section>

        <section aria-labelledby="terms-termination">
          <h2 id="terms-termination" className="text-lg font-semibold text-gray-900 mb-3">
            9. Termination
          </h2>
          <p>
            You may delete your account at any time
            {CONTACT_EMAIL ? (
              <>
                {" "}by emailing{" "}
                <a href={`mailto:${CONTACT_EMAIL}`} className="text-brand-600 underline">
                  {CONTACT_EMAIL}
                </a>
              </>
            ) : (
              <>
                {" "}via our{" "}
                <Link href="/#lead-form" className="text-brand-600 underline">
                  contact form
                </Link>
              </>
            )}
            . We may suspend accounts that violate these terms.
          </p>
        </section>

        <section aria-labelledby="terms-law">
          <h2 id="terms-law" className="text-lg font-semibold text-gray-900 mb-3">
            10. Governing law
          </h2>
          <p>
            These terms are governed by the laws of Ireland. Any disputes will be subject
            to the exclusive jurisdiction of the Irish courts.
          </p>
        </section>
      </div>

      <div className="mt-10 pt-6 border-t border-gray-100 text-sm text-gray-500">
        <Link href="/privacy" className="text-brand-600 underline mr-4">
          Privacy Policy
        </Link>
        <Link href="/" className="text-brand-600 underline">
          Back to home
        </Link>
      </div>
    </main>
  );
}
