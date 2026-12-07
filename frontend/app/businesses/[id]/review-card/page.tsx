"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import AppShell from "@/components/AppShell";

interface ReviewLink {
  slug: string;
  public_url: string;
}

export default function ReviewCardPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const [bizName, setBizName] = useState("");
  const [hasGoogleReviewUrl, setHasGoogleReviewUrl] = useState(false);
  const [link, setLink] = useState<ReviewLink | null>(null);
  const [loadError, setLoadError] = useState("");
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState("");

  useEffect(() => {
    if (!user) return;
    Promise.all([
      apiFetch(`/businesses/${id}`).then((r) => r.json()),
      apiFetch(`/businesses/${id}/review-link`).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([biz, rl]) => {
        setBizName(biz.name ?? "");
        setHasGoogleReviewUrl(!!biz.google_review_url);
        setLink(rl);
      })
      .catch(() => setLoadError("Could not load review card"));
  }, [user, id]);

  async function generateLink() {
    setGenerating(true);
    setGenError("");
    try {
      const r = await apiFetch(`/businesses/${id}/review-link`, { method: "POST" });
      const body = await r.json();
      if (!r.ok) {
        setGenError(body.detail ?? "Failed to generate review link");
      } else {
        setLink(body);
      }
    } catch {
      setGenError("Could not connect to server");
    } finally {
      setGenerating(false);
    }
  }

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
      <style>{`
        @media print {
          @page { size: A5; margin: 12mm; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .no-print { display: none !important; }
        }
      `}</style>

      <div className="max-w-sm space-y-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-semibold text-gray-900">Review card</h1>
          <button
            onClick={() => window.print()}
            disabled={!link}
            className="no-print text-xs font-medium px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 disabled:hover:bg-gray-100 disabled:hover:text-gray-600"
          >
            Print / Save PDF
          </button>
        </div>
        <p className="no-print text-sm text-gray-500">
          Print this card and display it in your business. Customers scan the QR code to leave a Google review.
        </p>
      </div>

      <div className="mt-8 flex justify-center">
        {loadError ? (
          <p className="text-sm text-red-600">{loadError}</p>
        ) : (
          <div className="flex flex-col items-center gap-6 text-center max-w-xs w-full border border-gray-200 rounded-2xl p-8 print:border-none print:rounded-none print:max-w-full">
            <h2 className="text-2xl font-bold text-gray-900">{bizName || "…"}</h2>

            {link ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrSrc} alt="QR code" className="w-48 h-48" />
                <div className="space-y-1">
                  <p className="text-lg font-medium text-gray-700">Scan to leave us a review</p>
                  <p className="text-sm text-gray-400" lang="ur">اپنے فون کیمرے سے اسکین کریں</p>
                  <p className="text-xs text-gray-400 break-all mt-2">{link.public_url}</p>
                </div>
                <button
                  onClick={() => {
                    const a = document.createElement("a");
                    a.href = qrSrc;
                    a.download = "review-qr.png";
                    a.click();
                  }}
                  className="no-print text-xs text-blue-600 hover:underline"
                >
                  Download QR code
                </button>
              </>
            ) : !hasGoogleReviewUrl ? (
              <div className="no-print space-y-3">
                <p className="text-sm text-gray-700 font-medium">Google Review URL missing</p>
                <p className="text-xs text-gray-500">
                  Add your Google Review URL in the business settings before generating a review link.
                </p>
                <Link
                  href={`/businesses/${id}/edit`}
                  className="inline-block text-xs font-medium text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-4 py-2 rounded-lg transition-colors"
                >
                  Go to Edit business →
                </Link>
              </div>
            ) : (
              <div className="no-print space-y-3">
                <p className="text-sm text-gray-500">No review link yet.</p>
                <button
                  onClick={generateLink}
                  disabled={generating}
                  className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
                >
                  {generating ? "Generating…" : "Generate review link"}
                </button>
                {genError && <p className="text-xs text-red-600">{genError}</p>}
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
