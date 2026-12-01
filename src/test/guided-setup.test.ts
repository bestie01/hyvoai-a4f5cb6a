import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_GUIDED_SETUP_PROGRESS,
  clearGuidedSetupProgress,
  readGuidedSetupProgress,
  saveGuidedSetupProgress,
} from "@/lib/guided-setup";

beforeEach(() => localStorage.clear());

describe("resumable guided setup", () => {
  it("starts a new user at account connection", () => {
    expect(readGuidedSetupProgress("new-user")).toEqual(DEFAULT_GUIDED_SETUP_PROGRESS);
  });

  it("returns a user to their saved step and skipped steps", () => {
    saveGuidedSetupProgress("returning-user", {
      activeStep: 3,
      skipped: ["production"],
      overlayReviewed: true,
      compact: false,
    });
    expect(readGuidedSetupProgress("returning-user")).toEqual({
      activeStep: 3,
      skipped: ["production"],
      overlayReviewed: true,
      compact: false,
    });
  });

  it("keeps users' progress separate and can reset it", () => {
    saveGuidedSetupProgress("user-a", { activeStep: 2, skipped: [], overlayReviewed: false, compact: true });
    expect(readGuidedSetupProgress("user-b").activeStep).toBe(0);
    clearGuidedSetupProgress("user-a");
    expect(readGuidedSetupProgress("user-a").activeStep).toBe(0);
  });

  it("ignores malformed saved progress", () => {
    localStorage.setItem("hyvo-guided-setup-v1-user-a", "{bad json");
    expect(readGuidedSetupProgress("user-a")).toEqual(DEFAULT_GUIDED_SETUP_PROGRESS);
  });
});
