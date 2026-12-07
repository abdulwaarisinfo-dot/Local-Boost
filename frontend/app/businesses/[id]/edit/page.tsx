"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import BusinessForm, { BusinessFormData } from "@/components/BusinessForm";
import ReviewLinkSection from "@/components/ReviewLinkSection";
import AppShell from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

export default function EditBusinessPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [initial, setInitial] = useState<Partial<BusinessFormData> | null>(null);
  const [bizName, setBizName] = useState("");
  const [fetchError, setFetchError] = useState("");

  useEffect(() => {
    if (!user) return;
    apiFetch(`/businesses/${id}`)
      .then((r) => {
        if (!r.ok) throw new Error("Not found");
        return r.json();
      })
      .then((data) => {
        setBizName(data.name ?? "");
        setInitial({
          name: data.name,
          category: data.category,
          address: data.address,
          city: data.city,
          country: data.country,
          phone: data.phone,
          website: data.website ?? "",
          google_maps_url: data.google_maps_url ?? "",
          google_review_url: data.google_review_url ?? "",
          services: data.services,
          service_area: data.service_area,
        });
      })
      .catch(() => setFetchError("Business not found"));
  }, [user, id]);

  async function handleSubmit(data: BusinessFormData) {
    const r = await apiFetch(`/businesses/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    if (!r.ok) {
      const body = await r.json();
      throw new Error(body.detail ?? "Failed to update business");
    }
    router.replace("/dashboard");
  }

  if (authLoading || (!initial && !fetchError)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-400">Loading…</p>
      </div>
    );
  }

  return (
    <AppShell
      user={user}
      breadcrumbs={[
        { label: "Dashboard", href: "/dashboard" },
        { label: bizName || "Business" },
        { label: "Edit" },
      ]}
    >
      <div className="max-w-xl w-full space-y-6">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-xl font-semibold text-gray-900">Edit business</h1>
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <Link
              href={`/businesses/${id}/reviews`}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap"
            >
              Reviews &amp; drafts
            </Link>
            <Link
              href={`/businesses/${id}/review-card`}
              className="text-xs font-medium text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap"
            >
              Review card
            </Link>
          </div>
        </div>

        {fetchError ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <p className="text-sm text-red-700">{fetchError}</p>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6">
              <BusinessForm initial={initial!} onSubmit={handleSubmit} submitLabel="Save changes" />
            </div>
            <ReviewLinkSection
              bizId={id as string}
              hasGoogleReviewUrl={!!initial?.google_review_url}
            />
          </>
        )}
      </div>
    </AppShell>
  );
}
