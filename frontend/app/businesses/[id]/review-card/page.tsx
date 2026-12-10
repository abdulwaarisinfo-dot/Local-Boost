"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import AppShell from "@/components/AppShell";

interface ReviewLink {
  slug: string;
  public_url: string;
}

interface SlugAvailability {
  available: boolean;
  reason?: string; // "reserved" | "taken" | "invalid_format"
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

  // Slug editor state
  const [editingSlug, setEditingSlug] = useState(false);
  const [slugDraft, setSlugDraft] = useState("");
  const [slugAvail, setSlugAvail] = useState<SlugAvailability | null>(null);
  const [slugChecking, setSlugChecking] = useState(false);
  const [slugSaving, setSlugSaving] = useState(false);
  const [slugError, setSlugError] = useState("");
  const checkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState<"png" | "pdf" | null>(null);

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

  function startEditSlug() {
    setSlugDraft(link?.slug ?? "");
    setSlugAvail(null);
    setSlugError("");
    setEditingSlug(true);
  }

  function cancelEditSlug() {
    setEditingSlug(false);
    setSlugDraft("");
    setSlugAvail(null);
    setSlugError("");
    if (checkTimer.current) clearTimeout(checkTimer.current);
  }

  function onSlugInput(value: string) {
    setSlugDraft(value);
    setSlugAvail(null);
    setSlugError("");
    if (checkTimer.current) clearTimeout(checkTimer.current);
    if (!value) return;
    checkTimer.current = setTimeout(async () => {
      setSlugChecking(true);
      try {
        const r = await apiFetch(
          `/businesses/${id}/review-link/slug/check?slug=${encodeURIComponent(value)}`
        );
        if (r.ok) setSlugAvail(await r.json());
      } finally {
        setSlugChecking(false);
      }
    }, 400);
  }

  async function saveSlug() {
    if (!slugDraft) return;
    setSlugSaving(true);
    setSlugError("");
    try {
      const r = await apiFetch(`/businesses/${id}/review-link`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: slugDraft }),
      });
      const body = await r.json();
      if (!r.ok) {
        setSlugError(body.detail ?? "Could not save slug");
      } else {
        setLink(body);
        setEditingSlug(false);
      }
    } catch {
      setSlugError("Could not connect to server");
    } finally {
      setSlugSaving(false);
    }
  }

  async function downloadPng() {
    if (!cardRef.current || !link) return;
    setDownloading("png");
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 3, cacheBust: true });
      const a = document.createElement("a");
      a.download = `${link.slug}-review-card.png`;
      a.href = dataUrl;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      console.error("PNG download failed", err);
    } finally {
      setDownloading(null);
    }
  }

  async function downloadPdf() {
    if (!cardRef.current || !link) return;
    setDownloading("pdf");
    try {
      const { toCanvas } = await import("html-to-image");
      const { default: jsPDF } = await import("jspdf");
      const PIXEL_RATIO = 3;
      const canvas = await toCanvas(cardRef.current, { pixelRatio: PIXEL_RATIO });
      const imgData = canvas.toDataURL("image/png");
      const MM_PER_PX = 25.4 / 96;
      const widthMm = (canvas.width / PIXEL_RATIO) * MM_PER_PX;
      const heightMm = (canvas.height / PIXEL_RATIO) * MM_PER_PX;
      const pdf = new jsPDF({ unit: "mm", format: [widthMm, heightMm] });
      pdf.addImage(imgData, "PNG", 0, 0, widthMm, heightMm);
      pdf.save(`${link.slug}-review-card.pdf`);
    } catch (err) {
      console.error("PDF download failed", err);
    } finally {
      setDownloading(null);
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

  // Availability indicator label
  const availLabel =
    slugChecking ? "checking…"
    : slugAvail === null ? ""
    : slugAvail.available ? "available"
    : slugAvail.reason === "reserved" ? "reserved word"
    : slugAvail.reason === "invalid_format" ? "invalid format"
    : "already taken";

  const availColor =
    slugAvail?.available ? "text-green-600" : "text-red-600";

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
          @page { size: A4 portrait; margin: 0; }
          body { margin: 0; padding: 0; background: white; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          .no-print { display: none !important; }
        }
      `}</style>

      {/* Page header — hidden on print */}
      <div className="no-print max-w-sm space-y-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-xl font-semibold text-gray-900">Review card</h1>
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <button
              onClick={downloadPng}
              disabled={!link || !!downloading}
              className="text-xs font-medium px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 disabled:hover:bg-gray-100 disabled:hover:text-gray-600"
            >
              {downloading === "png" ? "Saving…" : "Download PNG"}
            </button>
            <button
              onClick={downloadPdf}
              disabled={!link || !!downloading}
              className="text-xs font-medium px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 disabled:hover:bg-gray-100 disabled:hover:text-gray-600"
            >
              {downloading === "pdf" ? "Saving…" : "Download PDF"}
            </button>
            <button
              onClick={() => window.print()}
              disabled={!link}
              className="text-xs font-medium px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 disabled:hover:bg-gray-100 disabled:hover:text-gray-600"
            >
              Print / Save PDF
            </button>
          </div>
        </div>
        <p className="text-sm text-gray-500">
          Print this card and display it in your business. Customers scan the QR code to leave a Google review.
        </p>
      </div>

      {/* Card */}
      <div className="mt-8 flex justify-center print:mt-0 print:min-h-screen print:items-center">
        {loadError ? (
          <p className="text-sm text-red-600">{loadError}</p>
        ) : (
          <div
            ref={cardRef}
            data-testid="review-card"
            className="flex flex-col items-center gap-5 text-center max-w-xs w-full rounded-3xl shadow-md p-8 print:shadow-none print:rounded-none print:max-w-none print:w-[70%] print:break-inside-avoid"
            style={{ backgroundColor: "#F9F5EE" }}
          >
            {/* Business name */}
            <h2 className="text-xl font-bold text-gray-900">{bizName || "…"}</h2>

            {link ? (
              <>
                {/* Platform label */}
                <p className="text-xs font-medium text-gray-400 tracking-wide uppercase -mb-2">
                  Review us on Google
                </p>

                {/* Card headline */}
                <p className="text-2xl font-bold text-gray-800 leading-snug">
                  Tell us about your visit
                </p>

                {/* QR code — no overlay */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrSrc}
                  alt="QR code for Google review"
                  className="w-48 h-48"
                  data-testid="review-qr-image"
                />

                {/* Non-interactive Scan Me pill — visible on screen AND in print */}
                <div
                  className="inline-flex items-center bg-blue-600 text-white text-sm font-semibold px-5 py-2.5 rounded-full select-none"
                  data-testid="scan-me-pill"
                >
                  Scan Me
                </div>

                {/* English subtitle */}
                <p className="text-sm text-gray-500">
                  Scan the QR code to review us on Google
                </p>

                {/* Download QR — hidden on print */}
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

      {/* Slug editor — hidden on print */}
      {link && (
        <div className="no-print mt-6 max-w-xs mx-auto space-y-2" data-testid="slug-editor">
          {!editingSlug ? (
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="truncate">
                Review link:{" "}
                <span className="font-mono text-gray-700" data-testid="slug-display">
                  {link.public_url}
                </span>
              </span>
              <button
                onClick={startEditSlug}
                className="shrink-0 text-blue-600 hover:text-blue-700 hover:underline"
                data-testid="slug-edit-btn"
              >
                Edit
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-1 text-xs text-gray-500">
                <span className="shrink-0 font-mono">…/r/</span>
                <input
                  type="text"
                  value={slugDraft}
                  onChange={(e) => onSlugInput(e.target.value)}
                  className="flex-1 border border-gray-300 rounded px-2 py-1 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="your-slug"
                  data-testid="slug-input"
                  autoFocus
                />
              </div>
              {(slugChecking || (slugAvail !== null && availLabel)) && (
                <p className={`text-xs ${slugChecking ? "text-gray-400" : availColor}`} data-testid="slug-avail">
                  {availLabel}
                </p>
              )}
              {slugError && <p className="text-xs text-red-600">{slugError}</p>}
              <div className="flex gap-2">
                <button
                  onClick={saveSlug}
                  disabled={slugSaving || !slugDraft || slugAvail?.available === false}
                  className="text-xs font-medium bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white px-3 py-1 rounded-lg transition-colors"
                  data-testid="slug-save-btn"
                >
                  {slugSaving ? "Saving…" : "Save"}
                </button>
                <button
                  onClick={cancelEditSlug}
                  className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1"
                  data-testid="slug-cancel-btn"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
