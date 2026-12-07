"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import BusinessForm, { BusinessFormData } from "@/components/BusinessForm";
import AppShell from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

export default function NewBusinessPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  async function handleSubmit(data: BusinessFormData) {
    const r = await apiFetch("/businesses", {
      method: "POST",
      body: JSON.stringify(data),
    });
    if (!r.ok) {
      const body = await r.json();
      throw new Error(body.detail ?? "Failed to create business");
    }
    router.replace("/dashboard");
  }

  if (loading) {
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
        { label: "New business" },
      ]}
    >
      <div className="max-w-xl w-full">
        <h1 className="text-xl font-semibold text-gray-900 mb-6">Add business</h1>
        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6">
          <BusinessForm onSubmit={handleSubmit} submitLabel="Create business" />
        </div>
      </div>
    </AppShell>
  );
}
