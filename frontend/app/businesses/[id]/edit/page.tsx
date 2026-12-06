"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import BusinessForm, { BusinessFormData } from "@/components/BusinessForm";
import ReviewLinkSection from "@/components/ReviewLinkSection";
import { apiFetch } from "@/lib/api";

export default function EditBusinessPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [initial, setInitial] = useState<Partial<BusinessFormData> | null>(null);
  const [fetchError, setFetchError] = useState("");

  useEffect(() => {
    if (!user) return;
    apiFetch(`/businesses/${id}`)
      .then((r) => {
        if (!r.ok) throw new Error("Not found");
        return r.json();
      })
      .then((data) =>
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
        })
      )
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
    return <div className="min-h-screen flex items-center justify-center text-gray-500">Loading…</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm px-6 py-4">
        <Link href="/dashboard" className="text-sm text-blue-600 hover:underline">
          ← Back to dashboard
        </Link>
      </header>
      <main className="max-w-xl mx-auto px-6 py-8 space-y-8">
        <div>
          <h1 className="text-xl font-semibold text-gray-800 mb-6">Edit business</h1>
          {fetchError ? (
            <p className="text-red-600 text-sm">{fetchError}</p>
          ) : (
            <div className="bg-white rounded-xl shadow-sm p-6">
              <BusinessForm initial={initial!} onSubmit={handleSubmit} submitLabel="Save changes" />
            </div>
          )}
        </div>

        {!fetchError && (
          <ReviewLinkSection
            bizId={id as string}
            hasGoogleReviewUrl={!!initial?.google_review_url}
          />
        )}

        {!fetchError && (
          <div className="flex justify-center gap-6">
            <Link
              href={`/businesses/${id}/reviews`}
              className="text-sm text-blue-600 hover:underline"
            >
              Manage reviews & reply drafts →
            </Link>
            <Link
              href={`/businesses/${id}/review-card`}
              className="text-sm text-blue-600 hover:underline"
            >
              Printable review card →
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
