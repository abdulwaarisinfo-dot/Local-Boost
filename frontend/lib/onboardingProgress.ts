// Pure function — no React, no side-effects. Importable in tests via page.evaluate.

export interface OnboardingData {
  hasBusiness: boolean;
  hasGoogleUrl: boolean;
  hasReviewLink: boolean;
  hasReview: boolean;
}

export interface OnboardingProgress {
  /** 1-indexed current step (5 means all done). */
  step: 1 | 2 | 3 | 4 | 5;
  completedSteps: number;
  total: 4;
  isComplete: boolean;
}

export function deriveProgress(
  data: Partial<OnboardingData>
): OnboardingProgress {
  const {
    hasBusiness = false,
    hasGoogleUrl = false,
    hasReviewLink = false,
    hasReview = false,
  } = data;

  let completedSteps = 0;
  let step: 1 | 2 | 3 | 4 | 5 = 1;

  if (hasBusiness) {
    completedSteps++;
    step = 2;
  }
  if (hasGoogleUrl) {
    completedSteps++;
    step = 3;
  }
  if (hasReviewLink) {
    completedSteps++;
    step = 4;
  }
  if (hasReview) {
    completedSteps++;
    step = 5;
  }

  return {
    step,
    completedSteps,
    total: 4,
    isComplete: step === 5,
  };
}

export const STEP_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: "Add your business",
  2: "Add your Google review link",
  3: "Your review card",
  4: "Try a sample review",
};
