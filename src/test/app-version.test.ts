import { describe, expect, it } from "vitest";
import { APP_VERSION } from "@/lib/app-version";
import rootPkg from "../../package.json";
import electronPkg from "../../electron/package.json";

describe("version shown in the app", () => {
  it("matches package.json and electron/package.json", () => {
    expect(APP_VERSION).toBe(rootPkg.version);
    expect(APP_VERSION).toBe(electronPkg.version);
  });
});
