import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { readSiteTests } from "./site-tests.ts";
import { writeHelpText } from "./write-help-text.ts";

function emptyFolder(): string {
  return mkdtempSync(path.join(tmpdir(), "help-text-"));
}

describe("The text that Help learns the site from", () => {
  test("has a file for each of the site's test files, named after it", () => {
    const folder = emptyFolder();

    writeHelpText(
      [
        {
          path: "test/landing.test.tsx",
          text: 'test("a visitor sees an empty Board", async () => {});',
        },
      ],
      folder,
    );

    expect(
      readFileSync(path.join(folder, "test/landing.test.tsx.txt"), "utf8"),
    ).toBe("A visitor sees an empty Board.");
  });

  test("is not written at all when one of the test files can't be read as code", () => {
    const folder = emptyFolder();
    const siteTests = [
      {
        path: "test/landing.test.tsx",
        text: 'test("a visitor sees an empty Board", async () => {});',
      },
      { path: "test/broken.test.tsx", text: "test(" },
    ];

    expect(() => writeHelpText(siteTests, folder)).toThrow(
      "test/broken.test.tsx",
    );
    expect(existsSync(path.join(folder, "test"))).toBe(false);
  });

  test("can be written from the tests that the site has now", () => {
    const folder = emptyFolder();

    writeHelpText(
      readSiteTests(path.resolve(import.meta.dirname, "..")),
      folder,
    );

    expect(existsSync(path.join(folder, "test/play.test.tsx.txt"))).toBe(true);
    expect(existsSync(path.join(folder, "e2e/two-players.spec.ts.txt"))).toBe(
      true,
    );
  });

  test("can't be empty, since Help would then know nothing about the site", () => {
    expect(() => writeHelpText([], emptyFolder())).toThrow(
      "The site's tests gave no text for Help",
    );
  });
});
