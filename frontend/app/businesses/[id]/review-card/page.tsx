"use client";

import { useEffect, useRef, useState } from "react";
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
        setLink(rl);
      })
      .catch(() => setError("Could not load review card"));
  }, [user, id]);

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

  if (authLoading) return null;

  const qrSrc = `/api/businesses/${id}/review-link/qr.png`;

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 print:p-0">
      <style>{`
        @media print {
          @page { size: A5; margin: 12mm; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .no-print { display: none; }
        }
      `}</style>

      <div className="no-print mb-6 flex items-center gap-3 flex-wrap justify-center">
        <button
          onClick={downloadPng}
          disabled={!link || !!downloading}
          className="bg-gray-100 hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed text-gray-700 text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          {downloading === "png" ? "Saving…" : "Download PNG"}
        </button>
        <button
          onClick={downloadPdf}
          disabled={!link || !!downloading}
          className="bg-gray-100 hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed text-gray-700 text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          {downloading === "pdf" ? "Saving…" : "Download PDF"}
        </button>
        <button
          onClick={() => window.print()}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
        >
          Print / Save as PDF
        </button>
        <span className="text-sm text-gray-500">Prints on A5 paper</span>
      </div>

      {error && <p className="text-red-600 text-sm">{error}</p>}

      {!error && (
        <div
          ref={cardRef}
          data-testid="review-card"
          className="flex flex-col items-center gap-6 text-center max-w-xs w-full border border-gray-200 rounded-2xl p-8 print:border-none print:rounded-none print:max-w-full"
        >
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
