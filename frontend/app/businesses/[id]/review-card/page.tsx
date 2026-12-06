"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";

interface ReviewLink {
  slug: string;
}

interface Business {
  name: string;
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

  if (authLoading) return null;

  const qrSrc = `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}/businesses/${id}/review-link/qr.png`;

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 print:p-0">
      <style>{`
        @media print {
          @page { size: A5; margin: 12mm; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .no-print { display: none; }
        }
      `}</style>

      <div className="no-print mb-6 text-sm text-gray-500 text-center">
        <button
          onClick={() => window.print()}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          Print / Save as PDF
        </button>
        <span className="ml-4">Prints on A5 paper</span>
      </div>

      {error && <p className="text-red-600 text-sm">{error}</p>}

      {!error && (
        <div className="flex flex-col items-center gap-6 text-center max-w-xs w-full border border-gray-200 rounded-2xl p-8 print:border-none print:rounded-none print:max-w-full">
          <h1 className="text-2xl font-bold text-gray-900">{bizName}</h1>

          {link ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrSrc}
                alt="QR code"
                className="w-48 h-48"
              />
              <p className="text-lg font-medium text-gray-700">Scan to leave us a review</p>
            </>
          ) : (
            <p className="text-sm text-gray-400">
              No review link yet. Generate one from the business edit page.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
