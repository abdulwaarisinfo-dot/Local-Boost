"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import AppShell from "@/components/AppShell";

interface ReviewLink {
  slug: string;
}

export default function ReviewCardPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const [bizName, setBizName] = useState("");
  const [link, setLink] = useState<ReviewLink | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    Promise.all([
      apiFetch(`/businesses/${id}`).then((r) => r.json()),
      apiFetch(`/businesses/${id}/review-link`).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([biz, rl]) => {
        setBizName(biz.name ?? "");
        setLink(rl);
      })
      .catch(() => setError("Could not load review card"));
  }, [user, id]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-400">Loading…</p>
      </div>
    );
  }

  const qrSrc = `/api/businesses/${id}/review-link/qr.png`;

  return (
    <AppShell
      user={user}
      breadcrumbs={[
        { label: "Dashboard", href: "/dashboard" },
        { label: bizName || "Business", href: `/businesses/${id}/edit` },
        { label: "Review card" },
      ]}
    >
      <div className="max-w-sm space-y-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-semibold text-gray-900">Review card</h1>
          <button
            onClick={() => window.print()}
            className="text-xs font-medium text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg transition-colors no-print"
          >
            Print / Save PDF
          </button>
        </div>
        <p className="text-sm text-gray-500 no-print">
          Print this card and display it in your business. Customers scan the QR code to leave a Google review.
        </p>
      </div>

      <style>{`
        @media print {
          @page { size: A5; margin: 12mm; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .no-print { display: none !important; }
        }
      `}</style>

      <div className="mt-8 flex justify-center">
        {error ? (
          <p className="text-sm text-red-600">{error}</p>
        ) : (
          <div className="flex flex-col items-center gap-6 text-center max-w-xs w-full border border-gray-200 rounded-2xl p-8 print:border-none print:rounded-none print:max-w-full">
            <h2 className="text-2xl font-bold text-gray-900">{bizName || "…"}</h2>

            {link ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrSrc} alt="QR code" className="w-48 h-48" />
                <p className="text-lg font-medium text-gray-700">Scan to leave us a review</p>
                <button
                  onClick={() => {
                    const a = document.createElement("a");
                    a.href = qrSrc;
                    a.download = "review-qr.png";
                    a.click();
                  }}
                  className="text-xs text-blue-600 hover:underline no-print"
                >
                  Download QR code
                </button>
              </>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-gray-500">No review link yet.</p>
                <p className="text-xs text-gray-400">
                  Go to Edit business and generate a review link first.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
