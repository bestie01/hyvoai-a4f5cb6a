import { beforeEach, describe, expect, it } from "vitest";
import {
  PLAN_LIMITS,
  canAddDestination,
  canEnableDestination,
  consumeAi,
  describePlanLimits,
  maxEnabledDestinations,
} from "@/lib/plan-limits";

beforeEach(() => localStorage.clear());

describe("daily AI cap", () => {
  it("blocks the Free plan after its daily AI actions are used", () => {
    const { aiDaily } = PLAN_LIMITS.free;
    for (let i = 0; i < aiDaily; i++) expect(consumeAi("user-1", PLAN_LIMITS.free).ok).toBe(true);
    const blocked = consumeAi("user-1", PLAN_LIMITS.free);
    expect(blocked.ok).toBe(false);
    expect(blocked.message).toMatch(/upgrade/i);
  });

  it("never blocks unlimited plans", () => {
    for (let i = 0; i < 200; i++) expect(consumeAi("user-2", PLAN_LIMITS.pro).ok).toBe(true);
  });

  it("requires a signed-in user", () => {
    expect(consumeAi(null, PLAN_LIMITS.pro).ok).toBe(false);
  });
});

describe("destination caps", () => {
  it("limits saved destinations to the plan maximum", () => {
    const starter = PLAN_LIMITS.starter;
    expect(canAddDestination(starter.maxDestinations - 1, starter)).toBe(true);
    expect(canAddDestination(starter.maxDestinations, starter)).toBe(false);
  });

  it("lets non-multistream plans stream to one destination at a time", () => {
    expect(maxEnabledDestinations(PLAN_LIMITS.starter)).toBe(1);
    expect(canEnableDestination(1, PLAN_LIMITS.starter)).toBe(false);
  });

  it("lets multistream plans enable up to their maximum", () => {
    const pro = PLAN_LIMITS.pro;
    expect(canEnableDestination(pro.maxDestinations - 1, pro)).toBe(true);
    expect(canEnableDestination(pro.maxDestinations, pro)).toBe(false);
  });
});

describe("pricing copy comes from the modelled limits", () => {
  it("describes each plan from PLAN_LIMITS", () => {
    expect(describePlanLimits(PLAN_LIMITS.free)).toEqual({ ai: "15 AI actions each day", destinations: "1 streaming destination" });
    expect(describePlanLimits(PLAN_LIMITS.starter)).toEqual({
      ai: "60 AI actions each day",
      destinations: "Save up to 3 destinations · stream to 1 at a time",
    });
    expect(describePlanLimits(PLAN_LIMITS.pro)).toEqual({
      ai: "Unlimited AI actions",
      destinations: "Multistream to up to 16 destinations at once",
    });
  });
});
