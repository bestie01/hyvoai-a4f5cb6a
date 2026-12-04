import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import electronPkg from "../../electron/package.json";

const workflow = readFileSync(
  `${process.cwd()}/.github/workflows/desktop-release.yml`,
  "utf8",
);

describe("desktop release packaging", () => {
  it.each(["win", "mac", "linux"])("builds %s artifacts without publishing during the build job", (platform) => {
    expect(workflow).toContain(`run: npx electron-builder --${platform} --publish never`);
    expect(workflow).not.toContain(`run: npx electron-builder --${platform} --publish always`);
  });

  it("cleans existing assets before the single final release upload", () => {
    const cleanupPosition = workflow.indexOf("- name: Clean up existing release assets");
    const releasePosition = workflow.indexOf("- name: Create Release");
    expect(cleanupPosition).toBeGreaterThan(-1);
    expect(releasePosition).toBeGreaterThan(cleanupPosition);
    expect(workflow).toContain("clobber: true");
    expect(workflow).toContain("npx --yes png-to-ico");
  });

  it("pins the Windows installer name checked by latest.yml", () => {
    expect(electronPkg.build.nsis.artifactName).toBe("Hyvo-Stream-Studio-Setup-${version}.${ext}");
    expect(electronPkg.version).toBe("2.5.3");
    expect("Hyvo-Stream-Studio-Setup-${version}.${ext}".replace("${version}", electronPkg.version).replace("${ext}", "exe"))
      .toBe("Hyvo-Stream-Studio-Setup-2.5.3.exe");
    expect(workflow).toContain("grep -m1 '^path:' latest.yml");
    expect(workflow).toContain('test -f "$f"');
  });

  it("packages every runtime entry file and the expected platform artifacts", () => {
    expect(electronPkg.build.files).toEqual(expect.arrayContaining(["src/**/*", "app/**/*", "splash.html"]));
    expect(electronPkg.build.mac.artifactName).toBe("Hyvo-Stream-Studio-${version}-${arch}.${ext}");
    expect(electronPkg.build.linux.artifactName).toBe("Hyvo-Stream-Studio-${version}.${ext}");
    expect(electronPkg.build.publish).toMatchObject({ provider: "github", releaseType: "release" });
  });
});
