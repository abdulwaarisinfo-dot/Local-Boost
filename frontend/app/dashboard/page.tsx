"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import AppShell from "@/components/AppShell";

interface Business {
  id: string;
  name: string;
  category: string;
  city: string;
  country: string;
}

const MAX_BUSINESSES = 5;

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [bizLoading, setBizLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    apiFetch("/businesses")
      .then((r) => r.json())
      .then((data) => Array.isArray(data) && setBusinesses(data))
      .finally(() => setBizLoading(false));
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-400">Loading…</p>
      </div>
    );
  }

  return (
    <AppShell user={user} breadcrumbs={[{ label: "Dashboard" }]}>
      <div className="space-y-6">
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
              className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              Add business
            </Link>
          )}
        </div>

        {bizLoading ? (
          <p className="text-sm text-gray-400">Loading…</p>
        ) : businesses.length === 0 ? (
          <div className="text-center py-16 border-2 border-dashed border-gray-200 rounded-xl">
            <p className="text-gray-700 font-medium mb-1">No businesses yet</p>
            <p className="text-sm text-gray-400 mb-5">
              Add your first business to start collecting Google reviews.
            </p>
            <Link
              href="/businesses/new"
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
            >
              Add your first business
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {businesses.map((biz) => (
              <li
                key={biz.id}
                className="bg-white rounded-xl border border-gray-200 px-5 py-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 truncate">{biz.name}</p>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {biz.category} · {biz.city}, {biz.country}
                    </p>
                  </div>
                  <Link
                    href={`/businesses/${biz.id}/edit`}
                    className="shrink-0 text-xs font-medium text-gray-600 hover:text-blue-600 border border-gray-200 hover:border-blue-300 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    Edit
                  </Link>
                </div>
                <div className="flex items-center gap-2 mt-3 flex-wrap">
                  <Link
                    href={`/businesses/${biz.id}/reviews`}
                    className="text-xs font-medium text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    Reviews &amp; drafts
                  </Link>
                  <Link
                    href={`/businesses/${biz.id}/review-card`}
                    className="text-xs font-medium text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg transition-colors"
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
