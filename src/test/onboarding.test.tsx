import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useOnboarding } from "@/hooks/useOnboarding";

const authState = vi.hoisted(() => ({ user: null as { id: string } | null }));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: authState.user }),
}));

beforeEach(() => {
  localStorage.clear();
  authState.user = { id: "streamer-1" };
});

describe("first-run and returning-user setup", () => {
  it("opens the guide for a first-run user", async () => {
    const { result } = renderHook(() => useOnboarding());
    await waitFor(() => expect(result.current.showWelcome).toBe(true));
    expect(result.current.isFirstVisit).toBe(true);
  });

  it("does not force a completed returning user through the guide", async () => {
    localStorage.setItem("hyvo-onboarding-completed-streamer-1", "true");
    const { result } = renderHook(() => useOnboarding());
    await waitFor(() => expect(result.current.isFirstVisit).toBe(false));
    expect(result.current.showWelcome).toBe(false);
  });

  it("persists completion across hook instances", async () => {
    const first = renderHook(() => useOnboarding());
    await waitFor(() => expect(first.result.current.showWelcome).toBe(true));
    act(() => first.result.current.completeWelcome());
    expect(localStorage.getItem("hyvo-onboarding-completed-streamer-1")).toBe("true");
    first.unmount();

    const returning = renderHook(() => useOnboarding());
    await waitFor(() => expect(returning.result.current.isFirstVisit).toBe(false));
    expect(returning.result.current.showWelcome).toBe(false);
  });

  it("keeps an unfinished guide eligible to reopen after dismissal", async () => {
    const first = renderHook(() => useOnboarding());
    await waitFor(() => expect(first.result.current.showWelcome).toBe(true));
    act(() => first.result.current.dismissWelcome());
    expect(first.result.current.showWelcome).toBe(false);
    expect(localStorage.getItem("hyvo-onboarding-completed-streamer-1")).toBeNull();
    first.unmount();

    const returning = renderHook(() => useOnboarding());
    await waitFor(() => expect(returning.result.current.showWelcome).toBe(true));
  });
});
