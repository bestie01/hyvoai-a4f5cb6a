import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import lockfile from "../../package-lock.json";

const projectRequire = createRequire(`${process.cwd()}/package.json`);
const viteRequire = createRequire(projectRequire.resolve("vite/package.json"));
const parser = viteRequire("rollup/parseAst") as {
  parseAst: (source: string) => { body: { type: string; phase?: string }[] };
};
const rollup = viteRequire("rollup") as { VERSION: string };

describe("production module-preload parser", () => {
  it("parses Vite's normal module-preload import as evaluation, not a source-phase import", () => {
    const declaration = parser.parseAst('import "vite/modulepreload-polyfill";').body[0];
    expect(declaration?.type).toBe("ImportDeclaration");
    expect(declaration?.phase ?? "evaluation").toBe("evaluation");
  });

  it("locks the Linux native parser to the same version as Vite's Rollup JavaScript", () => {
    expect(rollup.VERSION).toBe("4.62.2");
    expect(lockfile.packages["node_modules/@rollup/rollup-linux-x64-gnu"].version)
      .toBe(rollup.VERSION);
    expect(lockfile.packages["node_modules/@rollup/rollup-linux-x64-musl"].version)
      .toBe(rollup.VERSION);
  });
});