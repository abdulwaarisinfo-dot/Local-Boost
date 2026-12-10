import type { Metadata } from "next";
import Link from "next/link";
import { BRAND_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: `Demo — ${BRAND_NAME}`,
  robots: { index: false, follow: false },
};

// The demo page shows a static preview of the product experience.
// Real demo data is created by running: ALLOW_DEMO_SEED=1 python scripts/seed_demo.py
// When seeded, the review card is live at /r/demo.

export default function DemoPage() {
  return (
    <main className="max-w-2xl mx-auto px-4 py-12 space-y-8">
      {/* Demo banner */}
      <div
        role="status"
        className="bg-amber-50 border border-amber-300 rounded-xl px-5 py-3 flex items-center gap-3"
      >
        <span className="text-amber-700 font-bold text-sm uppercase tracking-widest">DEMO</span>
        <span className="text-amber-800 text-sm">
          This page shows example data. It is not a real business.
        </span>
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-gray-900">Demo Business (Demo Data)</h1>
        <p className="text-gray-500 text-sm">
          Category: Restaurant · City: Dublin
        </p>
      </div>

      <section aria-labelledby="demo-reviews-heading">
        <h2 id="demo-reviews-heading" className="text-lg font-semibold text-gray-900 mb-4">
          Sample reviews
        </h2>
        <ul className="space-y-4" role="list">
          {DEMO_REVIEWS.map((r) => (
            <li
              key={r.author}
              className="border border-gray-100 rounded-xl p-4 bg-white shadow-sm"
            >
              <div className="flex items-start justify-between gap-2 mb-1">
                <span className="font-medium text-gray-900 text-sm">{r.author}</span>
                <span
                  className="bg-amber-100 text-amber-700 text-xs px-2 py-0.5 rounded-full font-semibold shrink-0"
                  aria-label="Sample data"
                >
                  sample
                </span>
              </div>
              <div
                className="flex gap-0.5 mb-2"
                role="img"
                aria-label={`${r.rating} out of 5 stars`}
              >
                {Array.from({ length: 5 }, (_, i) => (
                  <svg
                    key={i}
                    viewBox="0 0 16 16"
                    fill={i < r.rating ? "#f59e0b" : "none"}
                    stroke={i < r.rating ? "#f59e0b" : "#d1d5db"}
                    strokeWidth="1.5"
                    className="w-4 h-4"
                    aria-hidden="true"
                  >
                    <path d="M8 1l1.9 3.8 4.2.6-3.1 3 .7 4.2L8 10.5 4.3 12.6l.7-4.2L2 5.4l4.2-.6z" />
                  </svg>
                ))}
              </div>
              <p className="text-sm text-gray-700">{r.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <div className="pt-4 border-t border-gray-100 text-sm text-gray-500 space-y-2">
        <p>
          Want to try the live review card?{" "}
          <Link href="/r/demo" className="text-brand-600 hover:underline">
            Open /r/demo
          </Link>{" "}
          (requires demo data to be seeded).
        </p>
        <p>
          Ready to get started?{" "}
          <Link href="/register" className="text-brand-600 hover:underline">
            Create your free account
          </Link>
        </p>
      </div>
    </main>
  );
}

const DEMO_REVIEWS = [
  {
    author: "Demo Customer A (sample)",
    rating: 5,
    text: "Great service, very friendly staff!",
  },
  {
    author: "Demo Customer B (sample)",
    rating: 4,
    text: "Good food, would visit again.",
  },
  {
    author: "Demo Customer C (sample)",
    rating: 5,
    text: "Amazing experience from start to finish.",
  },
  {
    author: "Demo Customer D (sample)",
    rating: 3,
    text: "Decent, but room for improvement.",
  },
];
