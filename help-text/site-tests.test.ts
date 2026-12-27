import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { readSiteTests } from "./site-tests.ts";

function siteWith(files: Record<string, string>): string {
  const site = mkdtempSync(path.join(tmpdir(), "site-"));
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(site, file)), { recursive: true });
    writeFileSync(path.join(site, file), text);
  }
  return site;
}

describe("The site's tests that Help learns from", () => {
  const landing = 'test("a visitor sees an empty Board")';
  const twoPlayers = 'test("two Players play a Game")';

  test("are every unit and end-to-end test, by path", () => {
    const site = siteWith({
      "test/landing.test.tsx": landing,
      "e2e/two-players.spec.ts": twoPlayers,
    });

    expect(readSiteTests(site)).toEqual([
      { path: "e2e/two-players.spec.ts", text: twoPlayers },
      { path: "test/landing.test.tsx", text: landing },
    ]);
  });

  test.each([
    ["the site's source code", "src/pages.tsx"],
    ["files that aren't code", "test/support/fixtures.json"],
    ["packages installed for the end-to-end tests", "e2e/node_modules/a.ts"],
    [
      "the test of Help itself, whose answers are made up",
      "test/help.test.tsx",
    ],
  ])("leave out %s", (_leftOut, file) => {
    const site = siteWith({
      "test/landing.test.tsx": landing,
      "e2e/two-players.spec.ts": twoPlayers,
      [file]: 'test("not for Help")',
    });

    expect(readSiteTests(site).map((siteTest) => siteTest.path)).toEqual([
      "e2e/two-players.spec.ts",
      "test/landing.test.tsx",
    ]);
  });
});
