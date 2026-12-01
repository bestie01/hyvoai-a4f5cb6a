export const GUIDED_SETUP_STEPS = [
  "accounts",
  "production",
  "details",
  "overlay",
  "readiness",
] as const;

export type GuidedSetupStepId = (typeof GUIDED_SETUP_STEPS)[number];

export interface GuidedSetupProgress {
  activeStep: number;
  skipped: GuidedSetupStepId[];
  overlayReviewed: boolean;
  compact: boolean;
}

const STORAGE_PREFIX = "hyvo-guided-setup-v1";

export const DEFAULT_GUIDED_SETUP_PROGRESS: GuidedSetupProgress = {
  activeStep: 0,
  skipped: [],
  overlayReviewed: false,
  compact: false,
};

function storageKey(userId: string) {
  return `${STORAGE_PREFIX}-${userId}`;
}

export function readGuidedSetupProgress(userId: string): GuidedSetupProgress {
  if (typeof window === "undefined") return { ...DEFAULT_GUIDED_SETUP_PROGRESS };
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return { ...DEFAULT_GUIDED_SETUP_PROGRESS };
    const value = JSON.parse(raw) as Partial<GuidedSetupProgress>;
    const activeStep = typeof value.activeStep === "number"
      ? Math.min(GUIDED_SETUP_STEPS.length - 1, Math.max(0, Math.floor(value.activeStep)))
      : 0;
    const skipped = Array.isArray(value.skipped)
      ? value.skipped.filter((id): id is GuidedSetupStepId =>
          typeof id === "string" && GUIDED_SETUP_STEPS.includes(id as GuidedSetupStepId),
        )
      : [];
    return {
      activeStep,
      skipped: [...new Set(skipped)],
      overlayReviewed: value.overlayReviewed === true,
      compact: value.compact === true,
    };
  } catch {
    return { ...DEFAULT_GUIDED_SETUP_PROGRESS };
  }
}

export function saveGuidedSetupProgress(userId: string, progress: GuidedSetupProgress) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(progress));
  } catch {
    // The checklist still works for this session if storage is unavailable.
  }
}

export function clearGuidedSetupProgress(userId: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(storageKey(userId));
  } catch {
    // Nothing else is required when storage is unavailable.
  }
}
