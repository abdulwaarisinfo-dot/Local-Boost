"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import BusinessForm, { BusinessFormData } from "@/components/BusinessForm";
import { apiFetch } from "@/lib/api";

export default function NewBusinessPage() {
  const router = useRouter();
  const { loading } = useAuth();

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
    return <div className="min-h-screen flex items-center justify-center text-gray-500">Loading…</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm px-6 py-4">
        <Link href="/dashboard" className="text-sm text-blue-600 hover:underline">
          ← Back to dashboard
        </Link>
      </header>
      <main className="max-w-xl mx-auto px-6 py-8">
        <h1 className="text-xl font-semibold text-gray-800 mb-6">Add business</h1>
        <div className="bg-white rounded-xl shadow-sm p-6">
          <BusinessForm onSubmit={handleSubmit} submitLabel="Create business" />
        </div>
      </main>
    </div>
  );
}
