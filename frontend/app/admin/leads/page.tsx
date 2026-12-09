"use client";

import type { Metadata } from "next";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

// noindex is set in frontend/app/admin/layout.tsx

interface Lead {
  id: string;
  name: string;
  business_name: string;
  phone: string | null;
  email: string | null;
  city: string | null;
  category: string | null;
  message: string | null;
  contacted: boolean;
  created_at: string;
}

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/admin/leads")
      .then(async (r) => {
        if (r.status === 401) {
          window.location.href = "/login";
          return;
        }
        if (r.status === 403) {
          setError("You do not have admin access.");
          return;
        }
        if (!r.ok) {
          setError("Failed to load leads.");
          return;
        }
        setLeads(await r.json());
      })
      .catch(() => setError("Failed to load leads."))
      .finally(() => setLoading(false));
  }, []);

  const markContacted = async (id: string) => {
    const r = await apiFetch(`/admin/leads/${id}/contacted`, { method: "PATCH" });
    if (r.ok) {
      setLeads((prev) =>
        prev.map((l) => (l.id === id ? { ...l, contacted: true } : l))
      );
    }
  };

  if (loading) {
    return (
      <main className="p-8 text-sm text-gray-500" aria-live="polite">
        Loading…
      </main>
    );
  }

  if (error) {
    return (
      <main className="p-8">
        <p className="text-red-600 text-sm" role="alert">
          {error}
        </p>
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        Leads{" "}
        <span className="text-sm font-normal text-gray-400 ml-2">
          ({leads.length})
        </span>
      </h1>

      {leads.length === 0 ? (
        <p className="text-gray-500 text-sm">No leads yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full text-sm text-left" data-testid="leads-table">
            <thead className="bg-gray-50 text-gray-600 text-xs uppercase tracking-wider">
              <tr>
                <th scope="col" className="px-4 py-3">Date</th>
                <th scope="col" className="px-4 py-3">Name</th>
                <th scope="col" className="px-4 py-3">Business</th>
                <th scope="col" className="px-4 py-3">Contact</th>
                <th scope="col" className="px-4 py-3">City</th>
                <th scope="col" className="px-4 py-3">Category</th>
                <th scope="col" className="px-4 py-3">Message</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {leads.map((lead) => (
                <tr key={lead.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                    {new Date(lead.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">{lead.name}</td>
                  <td className="px-4 py-3 text-gray-700">{lead.business_name}</td>
                  <td className="px-4 py-3 text-gray-600 space-y-0.5">
                    {lead.phone && <div>{lead.phone}</div>}
                    {lead.email && (
                      <div>
                        <a
                          href={`mailto:${lead.email}`}
                          className="text-brand-600 hover:underline"
                        >
                          {lead.email}
                        </a>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{lead.city ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{lead.category ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-600 max-w-xs truncate">
                    {lead.message ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    {lead.contacted ? (
                      <span className="text-green-700 font-medium text-xs">Contacted</span>
                    ) : (
                      <span className="text-amber-600 text-xs">Pending</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {!lead.contacted && (
                      <button
                        onClick={() => markContacted(lead.id)}
                        className="text-xs text-brand-600 hover:text-brand-800 font-medium"
                        aria-label={`Mark ${lead.name} as contacted`}
                      >
                        Mark contacted
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
