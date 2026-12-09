"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { deriveProgress, STEP_LABELS, type OnboardingData } from "@/lib/onboardingProgress";

const DISMISSED_KEY = "lb_checklist_dismissed";

interface Props {
  bizId: string | null;
  data: OnboardingData;
}

function CheckIcon({ done }: { done: boolean }) {
  if (done) {
    return (
      <span
        aria-hidden="true"
        className="flex h-5 w-5 items-center justify-center rounded-full bg-green-100 text-green-600 shrink-0"
      >
        <svg viewBox="0 0 12 12" fill="currentColor" className="w-3 h-3">
          <path
            fillRule="evenodd"
            d="M10.293 2.293a1 1 0 011.414 1.414l-6 6a1 1 0 01-1.414 0l-3-3a1 1 0 111.414-1.414L5 7.586l5.293-5.293z"
            clipRule="evenodd"
          />
        </svg>
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-gray-300 shrink-0"
    />
  );
}

function stepHref(step: 1 | 2 | 3 | 4, bizId: string | null): string {
  // Steps 3 and 4 live on a business-specific page when possible
  if ((step === 3 || step === 4) && bizId) {
    return step === 3 ? `/businesses/${bizId}/review-card` : `/businesses/${bizId}/reviews`;
  }
  return `/onboarding`;
}

const STEP_DESCS: Record<1 | 2 | 3 | 4, string> = {
  1: "Tell us about your business",
  2: "Link your Google Business Profile",
  3: "Print your QR code review card",
  4: "Try the AI reply assistant",
};

export default function OnboardingChecklist({ bizId, data }: Props) {
  const [dismissed, setDismissed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      setDismissed(localStorage.getItem(DISMISSED_KEY) === "1");
    }
  }, []);

  const progress = deriveProgress(data);

  if (!mounted || dismissed || progress.isComplete) return null;

  function dismiss() {
    setDismissed(true);
    if (typeof window !== "undefined") {
      localStorage.setItem(DISMISSED_KEY, "1");
    }
  }

  const steps: Array<{ key: 1 | 2 | 3 | 4; done: boolean }> = [
    { key: 1, done: data.hasBusiness },
    { key: 2, done: data.hasGoogleUrl },
    { key: 3, done: data.hasReviewLink },
    { key: 4, done: data.hasReview },
  ];

  const nextStep = steps.find((s) => !s.done);

  return (
    <section
      data-testid="onb-checklist"
      aria-label="Setup checklist"
      className="bg-white rounded-xl border border-gray-200 shadow-card overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Inline SVG: rocket */}
          <span className="shrink-0 text-brand-500" aria-hidden="true">
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              className="w-4 h-4"
            >
              <path d="M10.293 3.293a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-7 7a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414l7-7zM5 13l2 2-2.5 1.5L5 13z" />
            </svg>
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900 leading-tight">
              Finish setting up Local Boost
            </p>
            <p className="text-xs text-gray-400 mt-0.5">
              {progress.completedSteps} of {progress.total} steps done
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss setup checklist"
          className="shrink-0 text-gray-400 hover:text-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-1 rounded"
        >
          <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4" aria-hidden="true">
            <path d="M4.293 4.293a1 1 0 011.414 0L8 6.586l2.293-2.293a1 1 0 111.414 1.414L9.414 8l2.293 2.293a1 1 0 01-1.414 1.414L8 9.414l-2.293 2.293a1 1 0 01-1.414-1.414L6.586 8 4.293 5.707a1 1 0 010-1.414z" />
          </svg>
        </button>
      </div>

      {/* Progress bar */}
      <div className="px-5 pt-3 pb-1">
        <div
          className="w-full bg-gray-100 rounded-full h-1"
          role="presentation"
        >
          <div
            className="bg-brand-500 h-1 rounded-full transition-all duration-500"
            style={{ width: `${(progress.completedSteps / progress.total) * 100}%` }}
          />
        </div>
      </div>

      {/* Steps */}
      <ol className="divide-y divide-gray-50 px-5 pb-4 pt-2 space-y-0">
        {steps.map(({ key, done }) => (
          <li key={key} className="py-2.5">
            <Link
              href={stepHref(key, bizId)}
              className={[
                "flex items-start gap-3 group focus:outline-none focus:ring-2 focus:ring-brand-400 focus:ring-offset-1 rounded",
                done ? "opacity-60" : "",
              ].join(" ")}
              aria-current={
                nextStep?.key === key ? "step" : undefined
              }
            >
              <CheckIcon done={done} />
              <div className="min-w-0 flex-1">
                <p
                  className={[
                    "text-sm font-medium leading-tight",
                    done
                      ? "line-through text-gray-400"
                      : nextStep?.key === key
                      ? "text-brand-600 group-hover:text-brand-700"
                      : "text-gray-700 group-hover:text-gray-900",
                  ].join(" ")}
                >
                  {STEP_LABELS[key]}
                </p>
                {!done && (
                  <p className="text-xs text-gray-400 mt-0.5">{STEP_DESCS[key]}</p>
                )}
              </div>
              {!done && nextStep?.key === key && (
                <span aria-hidden="true" className="text-brand-400 mt-0.5 shrink-0 text-sm">
                  →
                </span>
              )}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
