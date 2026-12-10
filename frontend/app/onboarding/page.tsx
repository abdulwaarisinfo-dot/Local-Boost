"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import BusinessForm, { BusinessFormData } from "@/components/BusinessForm";
import {
  deriveProgress,
  STEP_LABELS,
  type OnboardingData,
} from "@/lib/onboardingProgress";
import {
  GOOGLE_BUSINESS_PROFILE_SETUP_URL,
} from "@/lib/constants";

// ── types ────────────────────────────────────────────────────────────────────

interface Business {
  id: string;
  name: string;
  google_review_url: string | null;
  [key: string]: unknown;
}

interface ReviewLink {
  slug: string;
  public_url: string;
}

// ── progress bar ─────────────────────────────────────────────────────────────

function ProgressBar({
  step,
  total,
}: {
  step: number;
  total: number;
}) {
  return (
    <div
      role="progressbar"
      aria-valuenow={step}
      aria-valuemin={1}
      aria-valuemax={total}
      aria-label={`Step ${step} of ${total}`}
      className="flex gap-1.5"
    >
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
          className={[
            "h-1.5 flex-1 rounded-full transition-colors duration-300",
            i < step - 1
              ? "bg-brand-500"
              : i === step - 1
              ? "bg-brand-400"
              : "bg-gray-200",
          ].join(" ")}
        />
      ))}
    </div>
  );
}

// ── step header ───────────────────────────────────────────────────────────────

function StepHeader({
  step,
  total,
  title,
  description,
}: {
  step: number;
  total: number;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-6">
      <p className="text-xs font-medium text-gray-400 mb-3">
        Step {step} of {total}
      </p>
      <ProgressBar step={step} total={total} />
      <h1 className="text-xl font-semibold text-gray-900 mt-4">{title}</h1>
      <p className="text-sm text-gray-500 mt-1">{description}</p>
    </div>
  );
}

// ── Google review URL validator (mirrors backend allowed hosts) ────────────────

const ALLOWED_REVIEW_HOSTS = [
  "google.com",
  "search.google.com",
  "g.page",
  "maps.app.goo.gl",
];

function isValidReviewUrl(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    return ALLOWED_REVIEW_HOSTS.some(
      (h) => hostname === h || hostname.endsWith(`.${h}`)
    );
  } catch {
    return false;
  }
}

// ── Step 1: Add business ──────────────────────────────────────────────────────

function Step1({
  onDone,
}: {
  onDone: (biz: Business) => void;
}) {
  async function handleSubmit(data: BusinessFormData) {
    const r = await apiFetch("/businesses", {
      method: "POST",
      body: JSON.stringify(data),
    });
    if (!r.ok) {
      const body = await r.json();
      throw new Error(body.detail ?? "Failed to create business");
    }
    const biz = await r.json();
    onDone(biz);
  }

  return (
    <BusinessForm
      onSubmit={handleSubmit}
      submitLabel="Save and continue →"
    />
  );
}

// ── Step 2: Google review URL ─────────────────────────────────────────────────

function Step2({
  biz,
  onDone,
  onSkip,
}: {
  biz: Business;
  onDone: (updatedBiz: Business) => void;
  onSkip: () => void;
}) {
  const [url, setUrl] = useState(biz.google_review_url ?? "");
  const [urlError, setUrlError] = useState("");
  const [saving, setSaving] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  function validate(val: string) {
    if (!val) { setUrlError(""); return; }
    setUrlError(
      isValidReviewUrl(val)
        ? ""
        : "That doesn't look like a Google review link. Accepted: google.com, search.google.com, g.page, maps.app.goo.gl"
    );
  }

  async function handleSave() {
    if (!url) { onSkip(); return; }
    if (!isValidReviewUrl(url)) {
      setUrlError("Please enter a valid Google review URL before saving.");
      return;
    }
    setSaving(true);
    try {
      const r = await apiFetch(`/businesses/${biz.id}`, {
        method: "PUT",
        body: JSON.stringify({ ...biz, google_review_url: url }),
      });
      if (!r.ok) {
        const body = await r.json();
        setUrlError(body.detail ?? "Failed to save URL");
        return;
      }
      const updated = await r.json();
      onDone(updated);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <label
          htmlFor="onb-review-url"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Google Review URL
        </label>
        <input
          id="onb-review-url"
          ref={inputRef}
          type="url"
          value={url}
          onChange={(e) => { setUrl(e.target.value); validate(e.target.value); }}
          onBlur={(e) => validate(e.target.value)}
          placeholder="https://search.google.com/local/writereview?placeid=…"
          className={[
            "w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2",
            urlError
              ? "border-red-400 focus:ring-red-400"
              : "border-gray-300 focus:ring-brand-500",
          ].join(" ")}
        />
        {urlError && <p className="text-xs text-red-600 mt-1">{urlError}</p>}
        {!urlError && (
          <p className="text-xs text-gray-400 mt-1">
            Accepted: google.com, search.google.com, g.page, maps.app.goo.gl
          </p>
        )}
        {url && !urlError && (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 mt-2 text-xs text-brand-600 hover:text-brand-700 underline"
            aria-label="Test link"
          >
            Test link ↗
          </a>
        )}
      </div>

      {/* How to find your Google review link */}
      <div>
        <button
          type="button"
          aria-expanded={helpOpen}
          aria-controls="onb-url-help"
          onClick={() => setHelpOpen((o) => !o)}
          className="flex items-center gap-1.5 text-xs text-brand-600 hover:text-brand-700"
        >
          <span
            aria-hidden="true"
            className="transition-transform duration-200"
            style={{ display: "inline-block", transform: helpOpen ? "rotate(90deg)" : "none" }}
          >
            ▸
          </span>
          How do I find this link?
        </button>
        {helpOpen && (
          <ol
            id="onb-url-help"
            className="mt-2 ml-4 space-y-1 text-xs text-gray-600 list-decimal"
          >
            <li>
              Open{" "}
              <strong>Google Business Profile</strong>{" "}
              at <span className="font-mono text-gray-700">business.google.com</span>.
            </li>
            <li>Select your business listing.</li>
            <li>
              Click <strong>Ask for reviews</strong>.
            </li>
            <li>Copy the short link shown in the pop-up and paste it above.</li>
          </ol>
        )}
      </div>

      {/* No Google profile yet? */}
      <div className="rounded-lg bg-gray-50 border border-gray-200 p-4 text-sm">
        <p className="font-medium text-gray-700">No Google profile yet?</p>
        <p className="text-gray-500 mt-0.5 text-xs">
          You need a Google Business Profile before customers can leave reviews.
        </p>
        <a
          href={GOOGLE_BUSINESS_PROFILE_SETUP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 mt-2 text-xs font-medium text-brand-600 hover:text-brand-700 underline"
        >
          Set up Google Business Profile ↗
        </a>
      </div>

      <div className="flex flex-col gap-2 pt-2">
        <button
          onClick={handleSave}
          disabled={saving || !!urlError}
          className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-medium py-2.5 rounded-lg text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
        >
          {saving ? "Saving…" : url ? "Save and continue →" : "Skip — I'll add this later →"}
        </button>
        {url && (
          <button
            type="button"
            onClick={onSkip}
            className="text-xs text-gray-400 hover:text-gray-600 py-1 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-1 rounded"
          >
            Skip for now
          </button>
        )}
      </div>
    </div>
  );
}

// ── Step 3: Review card ───────────────────────────────────────────────────────

function Step3({
  biz,
  onDone,
  onSkip,
}: {
  biz: Business;
  onDone: (link: ReviewLink) => void;
  onSkip: () => void;
}) {
  const [link, setLink] = useState<ReviewLink | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    apiFetch(`/businesses/${biz.id}/review-link`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data) setLink(data); })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, [biz.id]);

  async function generate() {
    setGenerating(true);
    setError("");
    try {
      const r = await apiFetch(`/businesses/${biz.id}/review-link`, { method: "POST" });
      const body = await r.json();
      if (!r.ok) { setError(body.detail ?? "Failed to generate"); return; }
      setLink(body);
    } finally {
      setGenerating(false);
    }
  }

  if (!loaded) {
    return <p className="text-sm text-gray-400 py-4 text-center">Loading…</p>;
  }

  return (
    <div className="space-y-5">
      {!link ? (
        <div className="text-center py-6 space-y-4">
          {/* Inline SVG: QR placeholder */}
          <div className="mx-auto w-16 h-16 text-gray-300" aria-hidden="true">
            <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="2" width="26" height="26" rx="3" stroke="currentColor" strokeWidth="3"/>
              <rect x="10" y="10" width="10" height="10" fill="currentColor"/>
              <rect x="36" y="2" width="26" height="26" rx="3" stroke="currentColor" strokeWidth="3"/>
              <rect x="44" y="10" width="10" height="10" fill="currentColor"/>
              <rect x="2" y="36" width="26" height="26" rx="3" stroke="currentColor" strokeWidth="3"/>
              <rect x="10" y="44" width="10" height="10" fill="currentColor"/>
              <rect x="36" y="36" width="8" height="8" fill="currentColor"/>
              <rect x="48" y="36" width="8" height="8" fill="currentColor"/>
              <rect x="36" y="48" width="8" height="8" fill="currentColor"/>
              <rect x="48" y="48" width="8" height="8" fill="currentColor"/>
            </svg>
          </div>
          <p className="text-sm text-gray-600">
            Generate your QR code review card — customers scan it to leave a Google review.
          </p>
          {!biz.google_review_url && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Add your Google review URL first (Step 2) so the QR code links to your listing.
            </p>
          )}
          <button
            onClick={generate}
            disabled={generating || !biz.google_review_url}
            className="bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-medium px-6 py-2.5 rounded-lg text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
          >
            {generating ? "Generating…" : "Generate review card"}
          </button>
          {error && <p className="text-xs text-red-600">{error}</p>}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Card preview */}
          <div
            className="flex flex-col items-center gap-4 text-center rounded-3xl shadow-card p-6 mx-auto max-w-xs w-full"
            style={{ backgroundColor: "#F9F5EE" }}
          >
            <p className="text-xs font-medium text-gray-500 tracking-wide uppercase">
              Review us on Google
            </p>
            <p className="text-lg font-bold text-gray-900">{String(biz.name ?? "")}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/businesses/${biz.id}/review-link/qr.png`}
              alt="QR code for your Google review page"
              className="w-40 h-40"
              data-testid="onb-qr-image"
            />
            <p className="text-sm text-gray-500">Scan to leave a Google review</p>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2 justify-center">
            <a
              href={link.public_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700 bg-brand-50 hover:bg-brand-100 px-4 py-2 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-brand-400"
              data-testid="onb-scan-me"
            >
              Test on phone ↗
            </a>
            <button
              onClick={() => window.print()}
              className="text-sm font-medium text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-4 py-2 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-gray-400"
            >
              Print / Save PDF
            </button>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <button
              onClick={() => onDone(link)}
              className="w-full bg-brand-600 hover:bg-brand-700 text-white font-medium py-2.5 rounded-lg text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
            >
              Continue →
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onSkip}
        className="text-xs text-gray-400 hover:text-gray-600 block mx-auto transition-colors focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-1 rounded"
      >
        Skip for now
      </button>
    </div>
  );
}

// ── Step 4: Sample review ─────────────────────────────────────────────────────

const SAMPLE_REVIEW = {
  author_name: "Sample Customer",
  rating: 5,
  text: "Excellent service and very friendly staff. Would definitely recommend to friends and family!",
  source: "sample",
};

function Step4({
  biz,
  onDone,
}: {
  biz: Business;
  onDone: () => void;
}) {
  const [review, setReview] = useState<{ id: string } | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  async function addSample() {
    setAdding(true);
    setError("");
    try {
      const r = await apiFetch(`/businesses/${biz.id}/reviews`, {
        method: "POST",
        body: JSON.stringify(SAMPLE_REVIEW),
      });
      const body = await r.json();
      if (!r.ok) { setError(body.detail ?? "Failed to add sample"); return; }
      setReview(body);
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="space-y-5">
      {!review ? (
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            See how the AI reply assistant works. We&rsquo;ll add a clearly labelled sample review — you can delete it at any time.
          </p>
          <div className="rounded-xl border border-dashed border-gray-300 p-4 space-y-2 bg-gray-50">
            <div className="flex items-center gap-2">
              <span className="text-yellow-400">★★★★★</span>
              <span className="text-xs font-medium text-gray-500 bg-gray-200 rounded px-1.5 py-0.5">
                Sample
              </span>
            </div>
            <p className="text-sm text-gray-600 italic">&ldquo;{SAMPLE_REVIEW.text}&rdquo;</p>
            <p className="text-xs text-gray-400">— {SAMPLE_REVIEW.author_name}</p>
          </div>
          <button
            onClick={addSample}
            disabled={adding}
            className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-medium py-2.5 rounded-lg text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
            data-testid="onb-add-sample"
          >
            {adding ? "Adding…" : "Try with a sample review"}
          </button>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button
            type="button"
            onClick={onDone}
            className="w-full text-xs text-gray-400 hover:text-gray-600 py-1 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-1 rounded"
          >
            Skip — go to dashboard
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-green-700 bg-green-50 rounded-lg px-4 py-3 text-sm font-medium">
            <svg
              className="w-4 h-4 shrink-0"
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clipRule="evenodd"
              />
            </svg>
            Sample review added!
          </div>
          <p className="text-sm text-gray-600">
            Go to <strong>Reviews &amp; drafts</strong> to generate an AI reply draft. You can delete the sample review at any time.
          </p>
          <Link
            href={`/businesses/${biz.id}/reviews`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700 bg-brand-50 hover:bg-brand-100 px-4 py-2 rounded-lg transition-colors"
            data-testid="onb-go-reviews"
          >
            Go to Reviews &amp; drafts →
          </Link>
          <button
            onClick={onDone}
            className="w-full bg-brand-600 hover:bg-brand-700 text-white font-medium py-2.5 rounded-lg text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
          >
            Done — go to dashboard →
          </button>
        </div>
      )}
    </div>
  );
}

// ── All-done screen ───────────────────────────────────────────────────────────

function AllDoneScreen({ biz }: { biz: Business }) {
  const router = useRouter();

  useEffect(() => {
    const t = setTimeout(() => router.replace("/dashboard"), 2500);
    return () => clearTimeout(t);
  }, [router]);

  return (
    <div className="text-center space-y-4 py-8">
      <div className="mx-auto w-14 h-14 rounded-full bg-green-100 flex items-center justify-center" aria-hidden="true">
        <svg className="w-7 h-7 text-green-600" viewBox="0 0 20 20" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
            clipRule="evenodd"
          />
        </svg>
      </div>
      <h1 className="text-xl font-semibold text-gray-900">You&rsquo;re all set, {String(biz.name ?? "")}!</h1>
      <p className="text-sm text-gray-500">
        Your review card is ready. Share it with customers to start collecting Google reviews.
      </p>
      <p className="text-xs text-gray-400">Redirecting to your dashboard…</p>
      <Link
        href="/dashboard"
        className="inline-block text-sm text-brand-600 hover:text-brand-700 underline"
      >
        Go now →
      </Link>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function OnboardingPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const stepHeadingRef = useRef<HTMLDivElement>(null);

  const [pageLoading, setPageLoading] = useState(true);
  const [biz, setBiz] = useState<Business | null>(null);
  const [onbData, setOnbData] = useState<OnboardingData>({
    hasBusiness: false,
    hasGoogleUrl: false,
    hasReviewLink: false,
    hasReview: false,
  });
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  // ── load progress ─────────────────────────────────────────────────────────

  useEffect(() => {
    if (!user) return;

    async function load() {
      try {
        // 1. businesses
        const bizRes = await apiFetch("/businesses");
        const bizList: Business[] = bizRes.ok ? await bizRes.json() : [];
        const firstBiz = bizList[0] ?? null;

        if (!firstBiz) {
          setOnbData({ hasBusiness: false, hasGoogleUrl: false, hasReviewLink: false, hasReview: false });
          setCurrentStep(1);
          setPageLoading(false);
          return;
        }

        setBiz(firstBiz);

        // parallel: review-link + reviews
        const [rlRes, revRes] = await Promise.all([
          apiFetch(`/businesses/${firstBiz.id}/review-link`),
          apiFetch(`/businesses/${firstBiz.id}/reviews`),
        ]);

        const hasReviewLink = rlRes.ok;
        const reviews: unknown[] = revRes.ok ? await revRes.json() : [];

        const data: OnboardingData = {
          hasBusiness: true,
          hasGoogleUrl: !!firstBiz.google_review_url,
          hasReviewLink,
          hasReview: reviews.length > 0,
        };

        setOnbData(data);
        const p = deriveProgress(data);
        setCurrentStep(p.isComplete ? 5 : p.step);
      } finally {
        setPageLoading(false);
      }
    }

    load();
  }, [user]);

  // ── focus heading on step change ──────────────────────────────────────────

  useEffect(() => {
    stepHeadingRef.current?.focus();
  }, [currentStep]);

  // ── handlers ──────────────────────────────────────────────────────────────

  function handleBizCreated(newBiz: Business) {
    setBiz(newBiz);
    setOnbData((d) => ({ ...d, hasBusiness: true, hasGoogleUrl: !!newBiz.google_review_url }));
    setCurrentStep(2);
  }

  function handleUrlSaved(updatedBiz: Business) {
    setBiz(updatedBiz);
    setOnbData((d) => ({ ...d, hasGoogleUrl: !!updatedBiz.google_review_url }));
    setCurrentStep(3);
  }

  function handleReviewLinkDone(_link: ReviewLink) {
    setOnbData((d) => ({ ...d, hasReviewLink: true }));
    setCurrentStep(4);
  }

  function handleSampleDone() {
    setOnbData((d) => ({ ...d, hasReview: true }));
    router.replace("/dashboard");
  }

  // ── render ────────────────────────────────────────────────────────────────

  if (authLoading || pageLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-400">Loading…</p>
      </div>
    );
  }

  const TOTAL = 4;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
          <span className="font-semibold text-gray-900 text-sm">Local Boost</span>
          <Link
            href="/dashboard"
            className="text-xs text-gray-400 hover:text-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-1 rounded"
          >
            Skip setup
          </Link>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-8">
        {/* Focusable container so we can move focus on step change */}
        <div
          ref={stepHeadingRef}
          tabIndex={-1}
          className="focus:outline-none"
          aria-live="polite"
          aria-atomic="true"
        >
          {currentStep === 1 && (
            <>
              <StepHeader
                step={1}
                total={TOTAL}
                title={STEP_LABELS[1]}
                description="Tell us about your business so we can personalise your review card and customer page."
              />
              <Step1 onDone={handleBizCreated} />
            </>
          )}

          {currentStep === 2 && biz && (
            <>
              <StepHeader
                step={2}
                total={TOTAL}
                title={STEP_LABELS[2]}
                description="Customers scan your QR code to leave a Google review. You need your Google Review URL for this."
              />
              <Step2
                biz={biz}
                onDone={handleUrlSaved}
                onSkip={() => setCurrentStep(3)}
              />
            </>
          )}

          {currentStep === 3 && biz && (
            <>
              <StepHeader
                step={3}
                total={TOTAL}
                title={STEP_LABELS[3]}
                description="Print this card and display it in your business. Customers scan the QR code to leave a Google review."
              />
              <Step3
                biz={biz}
                onDone={handleReviewLinkDone}
                onSkip={() => setCurrentStep(4)}
              />
            </>
          )}

          {currentStep === 4 && biz && (
            <>
              <StepHeader
                step={4}
                total={TOTAL}
                title={STEP_LABELS[4]}
                description="See how the AI reply assistant works before your first real review arrives."
              />
              <Step4 biz={biz} onDone={handleSampleDone} />
            </>
          )}

          {currentStep === 5 && biz && <AllDoneScreen biz={biz} />}
        </div>
      </main>
    </div>
  );
}
