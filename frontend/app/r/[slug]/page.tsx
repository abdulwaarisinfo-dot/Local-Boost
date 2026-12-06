"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";

interface ReviewData {
  business_name: string;
  city: string;
  google_review_url: string;
}

export default function ReviewPage() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<ReviewData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [clicked, setClicked] = useState(false);

  useEffect(() => {
    apiFetch(`/public/review-links/${slug}`)
      .then((r) => {
        if (!r.ok) { setNotFound(true); return null; }
        return r.json();
      })
      .then((d) => { if (d) setData(d); })
      .catch(() => setNotFound(true));
  }, [slug]);

  async function handleReview() {
    if (!data) return;
    setClicked(true);
    // fire-and-forget click, don't await so navigation is instant
    apiFetch(`/public/review-links/${slug}/click`, { method: "POST" }).catch(() => {});
    window.location.href = data.google_review_url;
  }

  if (notFound) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <p className="text-gray-500">Review link not found.</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <p className="text-gray-400">Loading…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-6 py-12 text-center">
      <div className="max-w-sm w-full space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{data.business_name}</h1>
          <p className="text-gray-500 mt-1">{data.city}</p>
        </div>

        <p className="text-gray-700">
          Thank you for visiting us! Your feedback helps us improve and helps others find us.
        </p>

        <button
          onClick={handleReview}
          disabled={clicked}
          className="w-full bg-blue-600 hover:bg-blue-700 active:scale-95 disabled:opacity-60 text-white font-semibold text-lg py-4 rounded-xl transition-all"
        >
          Leave a review on Google
        </button>
      </div>
    </div>
  );
}
