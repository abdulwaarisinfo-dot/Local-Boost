"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import AppShell from "@/components/AppShell";
import OnboardingChecklist from "@/components/OnboardingChecklist";
import { type OnboardingData } from "@/lib/onboardingProgress";

interface Business {
  id: string;
  name: string;
  category: string;
  city: string;
  country: string;
  google_review_url: string | null;
}

const MAX_BUSINESSES = 5;

// Inline SVG: empty state illustration (building outline)
function EmptyIllustration() {
  return (
    <svg
      viewBox="0 0 80 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="mx-auto mb-4 w-20 h-16 text-gray-200"
      aria-hidden="true"
    >
      <rect x="12" y="22" width="56" height="38" rx="3" stroke="currentColor" strokeWidth="2.5" />
      <rect x="22" y="38" width="10" height="22" rx="1.5" fill="currentColor" />
      <rect x="48" y="38" width="10" height="22" rx="1.5" fill="currentColor" />
      <rect x="22" y="28" width="10" height="8" rx="1.5" fill="currentColor" />
      <rect x="48" y="28" width="10" height="8" rx="1.5" fill="currentColor" />
      <path d="M6 22L40 4l34 18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="40" cy="14" r="4" fill="currentColor" />
    </svg>
  );
}

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [bizLoading, setBizLoading] = useState(true);
  const [onbData, setOnbData] = useState<OnboardingData>({
    hasBusiness: false,
    hasGoogleUrl: false,
    hasReviewLink: false,
    hasReview: false,
  });

  useEffect(() => {
    if (!user) return;

    async function load() {
      try {
        const r = await apiFetch("/businesses");
        const bizList: Business[] = r.ok ? await r.json() : [];
        if (!Array.isArray(bizList)) return;
        setBusinesses(bizList);

        const firstBiz = bizList[0] ?? null;
        if (!firstBiz) {
          setOnbData({ hasBusiness: false, hasGoogleUrl: false, hasReviewLink: false, hasReview: false });
          return;
        }

        const [rlRes, revRes] = await Promise.all([
          apiFetch(`/businesses/${firstBiz.id}/review-link`),
          apiFetch(`/businesses/${firstBiz.id}/reviews`),
        ]);
        const reviews: unknown[] = revRes.ok ? await revRes.json() : [];

        setOnbData({
          hasBusiness: true,
          hasGoogleUrl: !!firstBiz.google_review_url,
          hasReviewLink: rlRes.ok,
          hasReview: Array.isArray(reviews) && reviews.length > 0,
        });
      } finally {
        setBizLoading(false);
      }
    }

    load();
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-400">Loading…</p>
      </div>
    );
  }

  const firstBizId = businesses[0]?.id ?? null;

  return (
    <AppShell user={user} breadcrumbs={[{ label: "Dashboard" }]}>
      <div className="space-y-6">
        {/* Onboarding checklist — shown until all 4 steps done */}
        {!bizLoading && (
          <OnboardingChecklist bizId={firstBizId} data={onbData} />
        )}

        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Your businesses</h1>
            {!bizLoading && businesses.length > 0 && (
              <p className="text-sm text-gray-500 mt-0.5">
                {businesses.length} of {MAX_BUSINESSES}
              </p>
            )}
          </div>
          {!bizLoading && businesses.length < MAX_BUSINESSES && (
            <Link
              href="/businesses/new"
              className="shrink-0 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
            >
              Add business
            </Link>
          )}
        </div>

        {bizLoading ? (
          <p className="text-sm text-gray-400">Loading…</p>
        ) : businesses.length === 0 ? (
          /* Empty state */
          <div className="text-center py-14 border-2 border-dashed border-gray-200 rounded-xl">
            <EmptyIllustration />
            <p className="text-gray-700 font-medium mb-1">No businesses yet</p>
            <p className="text-sm text-gray-400 mb-5 max-w-xs mx-auto">
              Add your first business to generate a QR code review card and start collecting Google reviews.
            </p>
            <Link
              href="/onboarding"
              className="inline-block bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
            >
              Start setup →
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {businesses.map((biz) => (
              <li
                key={biz.id}
                className="bg-white rounded-xl border border-gray-200 shadow-card px-5 py-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 truncate">{biz.name}</p>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {biz.category} · {biz.city}, {biz.country}
                    </p>
                    {!biz.google_review_url && (
                      <p className="text-xs text-amber-700 mt-1">
                        No Google review URL — customers can&rsquo;t leave reviews yet.{" "}
                        <Link href={`/businesses/${biz.id}/edit`} className="underline hover:text-amber-900">
                          Add it
                        </Link>
                      </p>
                    )}
                  </div>
                  <Link
                    href={`/businesses/${biz.id}/edit`}
                    className="shrink-0 text-xs font-medium text-gray-600 hover:text-brand-600 border border-gray-200 hover:border-brand-300 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-brand-400"
                  >
                    Edit
                  </Link>
                </div>
                <div className="flex items-center gap-2 mt-3 flex-wrap">
                  <Link
                    href={`/businesses/${biz.id}/reviews`}
                    className="text-xs font-medium text-brand-600 hover:text-brand-700 bg-brand-50 hover:bg-brand-100 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-brand-400"
                  >
                    Reviews &amp; drafts
                  </Link>
                  <Link
                    href={`/businesses/${biz.id}/review-card`}
                    className="text-xs font-medium text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-gray-400"
                  >
                    Review card
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}

        {!bizLoading && businesses.length >= MAX_BUSINESSES && (
          <p className="text-xs text-gray-400 text-center pt-2">
            Maximum of {MAX_BUSINESSES} businesses reached.
          </p>
        )}
      </div>
    </AppShell>
  );
}
