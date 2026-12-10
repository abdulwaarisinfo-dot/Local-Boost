import type { Metadata } from "next";
import Link from "next/link";
import {
  BRAND_NAME,
  BRAND_TAGLINE,
  BRAND_DESCRIPTION,
  CONTACT_EMAIL,
  WHATSAPP_NUMBER,
  SITE_URL,
} from "@/lib/constants";
import LeadForm from "@/components/LeadForm";

export const metadata: Metadata = {
  title: `${BRAND_NAME} — ${BRAND_TAGLINE}`,
  description: BRAND_DESCRIPTION,
  openGraph: {
    title: `${BRAND_NAME} — ${BRAND_TAGLINE}`,
    description: BRAND_DESCRIPTION,
    url: SITE_URL,
    siteName: BRAND_NAME,
    type: "website",
  },
  alternates: { canonical: SITE_URL },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: BRAND_NAME,
  description: BRAND_DESCRIPTION,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  url: SITE_URL,
};

// Features verified against the codebase before listing
const FEATURES = [
  {
    icon: "🔗",
    title: "Review link and QR card",
    desc: "A short, shareable link your customers tap to reach your Google review page, plus a printable QR code.",
  },
  {
    icon: "🖨️",
    title: "Printable card — English and Urdu",
    desc: "Download a ready-to-print card with both an English nudge line and an Urdu translation.",
  },
  {
    icon: "✏️",
    title: "Editable short link",
    desc: "Change your link slug any time from the dashboard — existing printed cards still work, the old URL still serves your review page.",
  },
  {
    icon: "🤖",
    title: "AI reply drafts",
    desc: "After you log a review, ask for an AI-drafted reply. Edit it, approve it, then copy it to Google yourself.",
  },
  {
    icon: "✅",
    title: "Onboarding checklist",
    desc: "A step-by-step checklist walks you through setup so nothing gets missed.",
  },
];

const COMING_SOON = [
  {
    title: "Automatic review import",
    desc: "Import your existing Google reviews automatically. Waiting on Google API approval.",
  },
  {
    title: "Weekly post ideas",
    desc: "AI-suggested post ideas based on your recent reviews.",
  },
  {
    title: "Rank checker",
    desc: "See where your business ranks for local search terms.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "1",
    title: "Add your business",
    desc: "Enter your business name, category, address, and your Google review page link.",
  },
  {
    step: "2",
    title: "Print your QR card",
    desc: "Download and print the card. Put it on your counter, table, or receipt.",
  },
  {
    step: "3",
    title: "Reply with AI drafts",
    desc: "When a customer reviews you, log it in the app and get an AI-drafted reply to edit and approve.",
  },
];

const FAQ = [
  {
    q: "How do my customers leave a review?",
    a: `They scan your QR code or tap your link, see a simple page with a nudge, and are taken to your Google Business Profile to post their own review in their own words.`,
  },
  {
    q: "Is Google directly connected?",
    a: `Not yet. ${BRAND_NAME} creates your review link and QR code. Importing existing reviews requires Google API approval, which we are working towards.`,
  },
  {
    q: "What does the AI do?",
    a: `After you log a customer review, the AI suggests a reply draft based on the review text and your business name. You read it, edit it, and approve it. The AI cannot post on your behalf.`,
  },
  {
    q: "How do I delete my account and data?",
    a: CONTACT_EMAIL
      ? `Email ${CONTACT_EMAIL} with the subject "Delete my account" and we will delete everything within 30 days.`
      : `Use the contact form below and we will delete everything within 30 days.`,
  },
];

export default function LandingPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* ── Nav ── */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <span className="font-bold text-brand-600 tracking-tight">{BRAND_NAME}</span>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/login" className="text-gray-600 hover:text-gray-900 transition-colors">
              Log in
            </Link>
            <Link
              href="/register"
              className="bg-brand-600 text-white px-4 py-1.5 rounded-lg hover:bg-brand-700 transition-colors font-medium"
            >
              Start free
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* ── Hero ── */}
        <section
          aria-labelledby="hero-heading"
          className="max-w-5xl mx-auto px-4 pt-16 pb-20 md:pt-24 md:pb-28 grid md:grid-cols-2 gap-12 items-center"
        >
          <div className="space-y-6">
            <h1
              id="hero-heading"
              className="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight"
            >
              More Google reviews.
              <br />
              <span className="text-brand-600">Faster replies.</span>
            </h1>
            <p className="text-lg text-gray-600 leading-relaxed">
              A QR card your customers scan to reach your Google review page, and AI-drafted
              replies you edit and approve. Built for local businesses.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/register"
                className="bg-brand-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-brand-700 transition-colors shadow-sm"
              >
                Start free
              </Link>
              <a
                href="#lead-form"
                className="border border-brand-300 text-brand-700 px-6 py-3 rounded-xl font-semibold hover:bg-brand-50 transition-colors"
              >
                Request a demo
              </a>
            </div>
          </div>

          {/* Product visual — built from the actual review card UI */}
          <div
            aria-label="Preview of the Local Boost review card"
            role="img"
            className="flex justify-center md:justify-end"
          >
            <ReviewCardPreview />
          </div>
        </section>

        {/* ── How it works ── */}
        <section
          aria-labelledby="hiw-heading"
          className="bg-gray-50 py-16 md:py-20"
        >
          <div className="max-w-4xl mx-auto px-4">
            <h2
              id="hiw-heading"
              className="text-2xl md:text-3xl font-bold text-gray-900 text-center mb-12"
            >
              How it works
            </h2>
            <ol className="grid md:grid-cols-3 gap-8" role="list">
              {HOW_IT_WORKS.map((step) => (
                <li key={step.step} className="flex flex-col items-start gap-3">
                  <span className="w-9 h-9 rounded-full bg-brand-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                    {step.step}
                  </span>
                  <h3 className="font-semibold text-gray-900">{step.title}</h3>
                  <p className="text-gray-600 text-sm leading-relaxed">{step.desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ── What you get ── */}
        <section
          aria-labelledby="features-heading"
          className="max-w-5xl mx-auto px-4 py-16 md:py-20"
        >
          <h2
            id="features-heading"
            className="text-2xl md:text-3xl font-bold text-gray-900 text-center mb-12"
          >
            What you get
          </h2>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6" role="list">
            {FEATURES.map((f) => (
              <li
                key={f.title}
                className="border border-gray-100 rounded-2xl p-5 shadow-sm hover:shadow-card transition-shadow bg-white"
              >
                <span className="text-2xl mb-3 block" aria-hidden="true">
                  {f.icon}
                </span>
                <h3 className="font-semibold text-gray-900 mb-1">{f.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{f.desc}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Coming soon ── */}
        <section
          aria-labelledby="soon-heading"
          className="bg-gray-50 py-16 md:py-20"
        >
          <div className="max-w-4xl mx-auto px-4">
            <div className="flex items-center gap-3 mb-10 justify-center">
              <h2 id="soon-heading" className="text-2xl md:text-3xl font-bold text-gray-900">
                Coming soon
              </h2>
              <span className="bg-amber-100 text-amber-800 text-xs font-semibold px-2.5 py-1 rounded-full">
                Not available yet
              </span>
            </div>
            <ul className="grid sm:grid-cols-3 gap-6" role="list">
              {COMING_SOON.map((item) => (
                <li
                  key={item.title}
                  className="border border-dashed border-gray-300 rounded-2xl p-5 bg-white"
                >
                  <h3 className="font-semibold text-gray-700 mb-1">{item.title}</h3>
                  <p className="text-sm text-gray-600 leading-relaxed">{item.desc}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── Fair-use ── */}
        <section
          aria-labelledby="fairuse-heading"
          className="max-w-3xl mx-auto px-4 py-14 text-center"
        >
          <h2 id="fairuse-heading" className="text-xl font-bold text-gray-900 mb-4">
            Same link for every customer
          </h2>
          <p className="text-gray-600 leading-relaxed">
            No review gating, no rewards, no pre-written reviews. Every customer gets the same
            link to your Google Business Profile, where they write their own review. Customers
            need a Google account to post, and you post replies yourself after editing the AI
            draft.
          </p>
        </section>

        {/* ── FAQ ── */}
        <section
          aria-labelledby="faq-heading"
          className="bg-gray-50 py-16 md:py-20"
        >
          <div className="max-w-2xl mx-auto px-4">
            <h2
              id="faq-heading"
              className="text-2xl md:text-3xl font-bold text-gray-900 text-center mb-10"
            >
              Questions
            </h2>
            <dl className="space-y-6">
              {FAQ.map((item) => (
                <div key={item.q}>
                  <dt className="font-semibold text-gray-900 mb-1">{item.q}</dt>
                  <dd className="text-gray-600 text-sm leading-relaxed">{item.a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* ── Lead form ── */}
        <section
          id="lead-form"
          aria-labelledby="contact-heading"
          className="max-w-xl mx-auto px-4 py-16 md:py-20"
        >
          <h2
            id="contact-heading"
            className="text-2xl md:text-3xl font-bold text-gray-900 text-center mb-2"
          >
            Request a demo
          </h2>
          <p className="text-center text-gray-500 text-sm mb-8">
            Fill in the form and we will reach out within two working days.
          </p>
          <LeadForm />
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-gray-100 bg-white">
        <div className="max-w-5xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-500">
          <span>© {new Date().getFullYear()} {BRAND_NAME}</span>
          <nav className="flex gap-5" aria-label="Footer navigation">
            <Link href="/privacy" className="hover:text-gray-900 transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-gray-900 transition-colors">
              Terms
            </Link>
            {CONTACT_EMAIL && (
              <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-gray-900 transition-colors">
                Contact
              </a>
            )}
            {WHATSAPP_NUMBER && (
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                className="hover:text-gray-900 transition-colors"
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp
              </a>
            )}
          </nav>
        </div>
      </footer>
    </>
  );
}

function ReviewCardPreview() {
  return (
    <div className="relative w-72 select-none" aria-hidden="true">
      <div className="bg-white rounded-3xl shadow-elevated border border-gray-100 p-6 space-y-4">
        {/* Header */}
        <div className="text-center space-y-1">
          <div className="text-xs font-medium text-gray-600 uppercase tracking-widest">
            Review Us
          </div>
          <div className="font-bold text-gray-900 text-lg">The Chai Stop</div>
          <div className="text-xs text-gray-500">Scan or tap the link below</div>
        </div>

        {/* QR code mockup */}
        <div className="flex justify-center">
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
            <svg
              width="96"
              height="96"
              viewBox="0 0 96 96"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              role="img"
              aria-label="QR code"
            >
              {/* Finder patterns */}
              <rect x="4" y="4" width="28" height="28" rx="4" fill="#1a1a1a" />
              <rect x="8" y="8" width="20" height="20" rx="2" fill="white" />
              <rect x="12" y="12" width="12" height="12" rx="2" fill="#1a1a1a" />

              <rect x="64" y="4" width="28" height="28" rx="4" fill="#1a1a1a" />
              <rect x="68" y="8" width="20" height="20" rx="2" fill="white" />
              <rect x="72" y="12" width="12" height="12" rx="2" fill="#1a1a1a" />

              <rect x="4" y="64" width="28" height="28" rx="4" fill="#1a1a1a" />
              <rect x="8" y="68" width="20" height="20" rx="2" fill="white" />
              <rect x="12" y="72" width="12" height="12" rx="2" fill="#1a1a1a" />

              {/* Data pattern (simplified) */}
              <rect x="40" y="4" width="4" height="4" fill="#1a1a1a" />
              <rect x="48" y="4" width="4" height="4" fill="#1a1a1a" />
              <rect x="56" y="4" width="4" height="4" fill="#1a1a1a" />
              <rect x="40" y="12" width="4" height="4" fill="#1a1a1a" />
              <rect x="52" y="12" width="4" height="4" fill="#1a1a1a" />
              <rect x="40" y="20" width="4" height="4" fill="#1a1a1a" />
              <rect x="48" y="20" width="4" height="4" fill="#1a1a1a" />
              <rect x="4" y="40" width="4" height="4" fill="#1a1a1a" />
              <rect x="12" y="40" width="4" height="4" fill="#1a1a1a" />
              <rect x="20" y="40" width="4" height="4" fill="#1a1a1a" />
              <rect x="40" y="40" width="12" height="4" fill="#3b6ef5" />
              <rect x="56" y="40" width="8" height="4" fill="#1a1a1a" />
              <rect x="68" y="40" width="4" height="4" fill="#1a1a1a" />
              <rect x="80" y="40" width="4" height="4" fill="#1a1a1a" />
              <rect x="88" y="40" width="4" height="4" fill="#1a1a1a" />
              <rect x="4" y="48" width="4" height="4" fill="#1a1a1a" />
              <rect x="20" y="48" width="4" height="4" fill="#1a1a1a" />
              <rect x="40" y="48" width="4" height="4" fill="#3b6ef5" />
              <rect x="52" y="48" width="4" height="4" fill="#1a1a1a" />
              <rect x="64" y="48" width="4" height="4" fill="#1a1a1a" />
              <rect x="76" y="48" width="4" height="4" fill="#1a1a1a" />
              <rect x="88" y="48" width="4" height="4" fill="#1a1a1a" />
              <rect x="4" y="56" width="4" height="4" fill="#1a1a1a" />
              <rect x="12" y="56" width="4" height="4" fill="#1a1a1a" />
              <rect x="24" y="56" width="4" height="4" fill="#1a1a1a" />
              <rect x="40" y="56" width="8" height="4" fill="#3b6ef5" />
              <rect x="56" y="56" width="4" height="4" fill="#1a1a1a" />
              <rect x="68" y="56" width="4" height="4" fill="#1a1a1a" />
              <rect x="80" y="56" width="4" height="4" fill="#1a1a1a" />
              <rect x="40" y="68" width="4" height="4" fill="#1a1a1a" />
              <rect x="52" y="68" width="4" height="4" fill="#1a1a1a" />
              <rect x="64" y="68" width="4" height="4" fill="#1a1a1a" />
              <rect x="76" y="68" width="4" height="4" fill="#1a1a1a" />
              <rect x="88" y="68" width="4" height="4" fill="#1a1a1a" />
              <rect x="40" y="76" width="4" height="4" fill="#1a1a1a" />
              <rect x="56" y="76" width="4" height="4" fill="#1a1a1a" />
              <rect x="72" y="76" width="4" height="4" fill="#1a1a1a" />
              <rect x="40" y="84" width="8" height="4" fill="#1a1a1a" />
              <rect x="60" y="84" width="4" height="4" fill="#1a1a1a" />
              <rect x="72" y="84" width="4" height="4" fill="#1a1a1a" />
              <rect x="84" y="84" width="8" height="4" fill="#1a1a1a" />
            </svg>
          </div>
        </div>

        {/* Link */}
        <div className="text-center">
          <span className="text-xs font-mono text-brand-600 bg-brand-50 px-3 py-1 rounded-full">
            lb.app/chai-stop
          </span>
        </div>

        {/* Urdu line */}
        <div
          className="text-center text-xs text-gray-400 font-urdu"
          dir="rtl"
          lang="ur"
          style={{ fontFamily: "var(--font-urdu, serif)" }}
        >
          براہ کرم اپنا تجربہ شیئر کریں
        </div>
      </div>

      {/* Floating badge */}
      <div className="absolute -top-3 -right-3 bg-brand-600 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-sm">
        AI replies
      </div>
    </div>
  );
}
