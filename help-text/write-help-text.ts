import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { digestedSiteTests } from "./site-test-digest.ts";
import type { SourceFile } from "./site-tests.ts";

/** Converts every test before it writes any, so Help never gets part of the site. */
export function writeHelpText(siteTests: SourceFile[], folder: string): void {
  const texts = digestedSiteTests(siteTests);
  if (texts.length === 0) {
    throw new Error("The site's tests gave no text for Help");
  }
  for (const { path: testPath, text } of texts) {
    const file = path.join(folder, `${testPath}.txt`);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
}
