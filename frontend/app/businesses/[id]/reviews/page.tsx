"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import AppShell from "@/components/AppShell";

interface Review {
  id: string;
  author_name: string | null;
  rating: number;
  text: string;
  source: string;
  created_at: string;
}

interface Draft {
  id: string;
  text: string;
  tone: string;
  status: string;
  needs_owner_attention: boolean;
  model: string;
}

const TONES = ["friendly", "professional"] as const;
type Tone = (typeof TONES)[number];

function Stars({ rating }: { rating: number }) {
  return (
    <span className="text-yellow-400 text-sm" aria-label={`${rating} out of 5 stars`}>
      {"★".repeat(rating)}{"☆".repeat(5 - rating)}
    </span>
  );
}

function ReviewCard({
  review,
  bizId,
  onDeleted,
}: {
  review: Review;
  bizId: string;
  onDeleted: (id: string) => void;
}) {
  const [tone, setTone] = useState<Tone>("friendly");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [draftText, setDraftText] = useState("");
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function generateDraft() {
    setGenerating(true);
    setError("");
    const r = await apiFetch(`/reviews/${review.id}/draft`, {
      method: "POST",
      body: JSON.stringify({ tone }),
    });
    const body = await r.json();
    if (!r.ok) {
      setError(body.detail ?? "Failed to generate draft");
    } else {
      setDraft(body);
      setDraftText(body.text);
    }
    setGenerating(false);
  }

  async function saveDraft() {
    if (!draft) return;
    setSaving(true);
    const r = await apiFetch(`/drafts/${draft.id}`, {
      method: "PUT",
      body: JSON.stringify({ text: draftText }),
    });
    if (r.ok) setDraft(await r.json());
    setSaving(false);
  }

  async function approveDraft() {
    if (!draft) return;
    const r = await apiFetch(`/drafts/${draft.id}/approve`, { method: "POST" });
    if (r.ok) setDraft(await r.json());
  }

  async function copyDraft() {
    await navigator.clipboard.writeText(draftText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function deleteReview() {
    const r = await apiFetch(`/reviews/${review.id}`, { method: "DELETE" });
    if (r.ok || r.status === 204) onDeleted(review.id);
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <Stars rating={review.rating} />
            {review.author_name && (
              <span className="text-sm font-medium text-gray-700">{review.author_name}</span>
            )}
          </div>
          <p className="text-sm text-gray-600 mt-1 whitespace-pre-wrap">{review.text}</p>
        </div>
        <button
          onClick={deleteReview}
          className="text-xs text-gray-400 hover:text-red-600 shrink-0 transition-colors"
        >
          Delete
        </button>
      </div>

      {!draft && (
        <div className="flex items-center gap-2 flex-wrap pt-1">
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value as Tone)}
            className="text-sm border border-gray-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {TONES.map((t) => (
              <option key={t} value={t}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </option>
            ))}
          </select>
          <button
            onClick={generateDraft}
            disabled={generating}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
          >
            {generating ? "Generating…" : "Generate reply"}
          </button>
          {error && <p className="text-xs text-red-600 w-full">{error}</p>}
        </div>
      )}

      {draft && (
        <div className="space-y-2 border-t border-gray-100 pt-3">
          {draft.needs_owner_attention && (
            <div className="flex items-start gap-1.5 bg-amber-50 border border-amber-200 text-amber-700 text-xs rounded-lg px-3 py-2">
              <span className="font-semibold shrink-0">Needs attention</span>
              <span>— low-rating review. Review this reply carefully before posting.</span>
            </div>
          )}

          <div className="text-xs text-gray-400 flex gap-3 flex-wrap">
            <span>Tone: {draft.tone}</span>
            <span>Model: {draft.model}</span>
            <span
              className={
                draft.status === "approved" ? "text-green-600 font-medium" : "text-gray-400"
              }
            >
              {draft.status === "approved" ? "Approved" : "Draft"}
            </span>
          </div>

          <textarea
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            disabled={draft.status === "approved"}
            rows={4}
            className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-500 resize-none"
          />

          <p className="text-xs text-gray-400 italic">
            Post this reply manually in Google Business Profile.
          </p>

          <div className="flex flex-wrap gap-2">
            {draft.status !== "approved" && (
              <>
                <button
                  onClick={saveDraft}
                  disabled={saving}
                  className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1.5 rounded-lg transition-colors"
                >
                  {saving ? "Saving…" : "Save edits"}
                </button>
                <button
                  onClick={approveDraft}
                  className="text-xs bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg transition-colors"
                >
                  Approve
                </button>
                <button
                  onClick={generateDraft}
                  disabled={generating}
                  className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1.5 rounded-lg transition-colors"
                >
                  {generating ? "…" : "Regenerate"}
                </button>
              </>
            )}
            <button
              onClick={copyDraft}
              className="text-xs text-blue-600 hover:underline transition-colors"
            >
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ReviewsPage() {
  const { id: bizId } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [bizName, setBizName] = useState("");
  const [form, setForm] = useState({ author_name: "", rating: 5, text: "" });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!user) return;
    apiFetch(`/businesses/${bizId}`)
      .then((r) => r.json())
      .then((d) => setBizName(d.name ?? ""));
    apiFetch(`/businesses/${bizId}/reviews`)
      .then((r) => r.json())
      .then((data) => Array.isArray(data) && setReviews(data));
  }, [user, bizId]);

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);
    const r = await apiFetch(`/businesses/${bizId}/reviews`, {
      method: "POST",
      body: JSON.stringify({
        author_name: form.author_name || null,
        rating: form.rating,
        text: form.text,
      }),
    });
    if (r.ok) {
      const newReview = await r.json();
      setReviews((prev) => [newReview, ...prev]);
      setForm({ author_name: "", rating: 5, text: "" });
    } else {
      const body = await r.json();
      setFormError(body.detail ?? "Failed to add review");
    }
    setSubmitting(false);
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-400">Loading…</p>
      </div>
    );
  }

  return (
    <AppShell
      user={user}
      breadcrumbs={[
        { label: "Dashboard", href: "/dashboard" },
        { label: bizName || "Business", href: `/businesses/${bizId}/edit` },
        { label: "Reviews & drafts" },
      ]}
    >
      <div className="max-w-2xl space-y-8">
        <div>
          <h1 className="text-xl font-semibold text-gray-900 mb-1">Reviews &amp; drafts</h1>
          <p className="text-sm text-gray-500">
            Add reviews here to generate AI reply drafts. Post replies manually in Google Business Profile.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Add a review</h2>
          <form onSubmit={submitReview} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Rating</label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, rating: n }))}
                    className={`text-2xl transition-colors ${
                      n <= form.rating ? "text-yellow-400" : "text-gray-300"
                    }`}
                    aria-label={`${n} star${n !== 1 ? "s" : ""}`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Author name <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <input
                type="text"
                value={form.author_name}
                onChange={(e) => setForm((f) => ({ ...f, author_name: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Review text</label>
              <textarea
                required
                rows={4}
                maxLength={2000}
                value={form.text}
                onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
              <p className="text-xs text-gray-400 text-right mt-0.5">{form.text.length}/2000</p>
            </div>
            {formError && <p className="text-sm text-red-600">{formError}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              {submitting ? "Adding…" : "Add review"}
            </button>
          </form>
        </div>

        {reviews.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-8">No reviews yet. Add one above.</p>
        ) : (
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-gray-700">
              {reviews.length} review{reviews.length !== 1 ? "s" : ""}
            </h2>
            {reviews.map((review) => (
              <ReviewCard
                key={review.id}
                review={review}
                bizId={bizId as string}
                onDeleted={(id) => setReviews((prev) => prev.filter((r) => r.id !== id))}
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
