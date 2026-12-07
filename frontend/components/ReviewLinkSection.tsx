"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

interface ReviewLink {
  slug: string;
  public_url: string;
  click_count: number;
  open_count: number;
  copy_count: number;
  skip_count: number;
  whatsapp_count: number;
}

interface Props {
  bizId: string;
  hasGoogleReviewUrl: boolean;
}

export default function ReviewLinkSection({ bizId, hasGoogleReviewUrl }: Props) {
  const [link, setLink] = useState<ReviewLink | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!bizId) return;
    apiFetch(`/businesses/${bizId}/review-link`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data) setLink(data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [bizId]);

  async function generate() {
    setGenerating(true);
    setError("");
    try {
      const r = await apiFetch(`/businesses/${bizId}/review-link`, { method: "POST" });
      const body = await r.json();
      if (!r.ok) {
        setError(body.detail ?? "Failed to generate link");
        return;
      }
      setLink(body);
    } catch {
      setError("Could not connect to server");
    } finally {
      setGenerating(false);
    }
  }

  async function copyUrl() {
    if (!link) return;
    await navigator.clipboard.writeText(link.public_url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function downloadQr() {
    const a = document.createElement("a");
    a.href = `/api/businesses/${bizId}/review-link/qr.png`;
    a.download = "review-qr.png";
    a.click();
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="text-base font-semibold text-gray-800 mb-1">Review request link</h2>
      <p className="text-sm text-gray-500 mb-4">
        Share this link or QR code with customers to collect Google reviews.{" "}
        <span className="text-gray-400 text-xs">
          Find your Google review link in Google Business Profile → &ldquo;Get more reviews&rdquo;.
        </span>
      </p>

      {loading ? (
        <p className="text-sm text-gray-400">Loading…</p>
      ) : !link ? (
        <>
          {!hasGoogleReviewUrl && (
            <p className="text-xs text-amber-600 mb-3">
              Add a Google Review URL to this business first (see the form above).
            </p>
          )}
          <button
            onClick={generate}
            disabled={generating || !hasGoogleReviewUrl}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            {generating ? "Generating…" : "Generate review link"}
          </button>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            <code className="text-xs bg-gray-100 px-2 py-1 rounded break-all">{link.public_url}</code>
            <button
              onClick={copyUrl}
              className="text-xs font-medium text-blue-600 hover:underline whitespace-nowrap"
            >
              {copied ? "Copied!" : "Copy link"}
            </button>
          </div>

          <div className="flex flex-col items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/businesses/${bizId}/review-link/qr.png`}
              alt="QR code for review link"
              className="w-40 h-40 border border-gray-200 rounded"
            />
            <button
              onClick={downloadQr}
              className="text-xs font-medium text-blue-600 hover:underline"
            >
              Download QR code
            </button>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs text-gray-500">
            <span>{link.open_count} page opens</span>
            <span>{link.copy_count} copy clicks</span>
            <span>{link.skip_count} skips</span>
            <span>{link.whatsapp_count} WhatsApp shares</span>
          </div>
        </div>
      )}
    </div>
  );
}
