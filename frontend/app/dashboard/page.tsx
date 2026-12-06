"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";

interface Business {
  id: string;
  name: string;
  category: string;
  city: string;
  country: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [bizLoading, setBizLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    apiFetch("/businesses")
      .then((r) => r.json())
      .then(setBusinesses)
      .finally(() => setBizLoading(false));
  }, [user]);

  async function handleLogout() {
    await apiFetch("/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-gray-500">Loading…</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm px-6 py-4 flex items-center justify-between">
        <span className="font-semibold text-gray-800">Local Boost</span>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-500">{user?.email}</span>
          <button
            onClick={handleLogout}
            className="text-sm text-red-600 hover:underline"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-semibold text-gray-800">Your businesses</h1>
          {businesses.length < 5 && (
            <Link
              href="/businesses/new"
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              Add business
            </Link>
          )}
        </div>

        {bizLoading ? (
          <p className="text-gray-500 text-sm">Loading businesses…</p>
        ) : businesses.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <p className="mb-4">No businesses yet.</p>
            <Link href="/businesses/new" className="text-blue-600 hover:underline text-sm">
              Add your first business →
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {businesses.map((biz) => (
              <li key={biz.id} className="bg-white rounded-xl shadow-sm px-5 py-4 flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-800">{biz.name}</p>
                  <p className="text-sm text-gray-500">
                    {biz.category} · {biz.city}, {biz.country}
                  </p>
                </div>
                <Link
                  href={`/businesses/${biz.id}/edit`}
                  className="text-sm text-blue-600 hover:underline"
                >
                  Edit
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
