import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import electronPkg from "../../electron/package.json";
import rootPkg from "../../package.json";

const workflow = readFileSync(
  `${process.cwd()}/.github/workflows/desktop-release.yml`,
  "utf8",
);
const npmConfig = readFileSync(`${process.cwd()}/.npmrc`, "utf8");

describe("desktop release packaging", () => {
  it("keeps the verified production build tool versions reproducible", () => {
    expect(rootPkg.devDependencies.vite).toBe("5.4.19");
    expect(rootPkg.dependencies["vite-plugin-pwa"]).toBe("1.1.0");
    expect(rootPkg.overrides.vite.rollup).toBe("4.62.2");
  });

  it("skips the unnecessary Linux server CUDA archive during root npm install", () => {
    expect(npmConfig).toMatch(/^onnxruntime-node-install-cuda=skip$/m);
  });

  it("uses a Node version compatible with the installed test dependencies", () => {
    expect(workflow.match(/node-version: '22'/g)).toHaveLength(3);
    expect(workflow).not.toContain("node-version: '20'");
  });

  it("installs the legacy crypt runtime before Linux dependency installation and packaging", () => {
    const linuxJob = workflow.split("  build-linux:")[1]?.split("  create-release:")[0] ?? "";
    const prerequisites = linuxJob.indexOf("sudo apt-get install -y --no-install-recommends libcrypt1 fakeroot rpm");
    expect(prerequisites).toBeGreaterThan(-1);
    expect(prerequisites).toBeLessThan(linuxJob.indexOf("run: npm install"));
    expect(linuxJob).toContain("ldconfig -p | grep 'libcrypt.so.1'");
    expect(linuxJob).toContain('test -s "Hyvo-Stream-Studio-${version}.deb"');
    expect(linuxJob).toContain('test -s "Hyvo-Stream-Studio-${version}.AppImage"');
  });

  it.each(["win", "mac", "linux"])("builds %s artifacts without publishing during the build job", (platform) => {
    expect(workflow).toContain(`run: npx electron-builder --${platform} --publish never`);
    expect(workflow).not.toContain(`run: npx electron-builder --${platform} --publish always`);
  });

  it("cleans existing assets before the single final release upload", () => {
    const cleanupPosition = workflow.indexOf("- name: Clean up existing release assets");
    const releasePosition = workflow.indexOf("- name: Create Release");
    expect(cleanupPosition).toBeGreaterThan(-1);
    expect(releasePosition).toBeGreaterThan(cleanupPosition);
    expect(workflow).toContain("uses: softprops/action-gh-release@v2");
    expect(workflow).toContain("overwrite_files: true");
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
