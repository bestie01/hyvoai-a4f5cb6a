import { describe, expect, it } from "vitest";
import {
  getAccountStatus,
  hasConfiguredDestination,
  hasReadyBroadcastTarget,
  isConnectionReady,
} from "@/lib/setup-readiness";

describe("honest account and broadcast readiness", () => {
  it("treats an expired token as needing reconnection, never as ready", () => {
    const expired = { isConnected: true, needsReconnect: true };
    expect(getAccountStatus(expired)).toBe("expired");
    expect(isConnectionReady(expired)).toBe(false);
    expect(hasReadyBroadcastTarget([], expired, null)).toBe(false);
  });

  it("reports provider errors without claiming a connection", () => {
    expect(getAccountStatus(null, "Provider unavailable")).toBe("error");
  });

  it("accepts only enabled destinations with real saved keys as RTMP targets", () => {
    const disabled = [{ is_enabled: false, stream_key: "saved-key" }];
    const enabled = [{ is_enabled: true, stream_key: "saved-key" }];
    expect(hasConfiguredDestination(disabled)).toBe(true);
    expect(hasReadyBroadcastTarget(disabled, null, null)).toBe(false);
    expect(hasReadyBroadcastTarget(enabled, null, null)).toBe(true);
  });

  it("does not turn an empty key into a configured destination", () => {
    expect(hasConfiguredDestination([{ is_enabled: true, stream_key: "  " }])).toBe(false);
  });
});
