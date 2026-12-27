import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

export interface SourceFile {
  path: string;
  text: string;
}

const TEST_FOLDERS = ["e2e", "test"];
const TEST_FILE = /\.tsx?$/;
const INSTALLED_PACKAGES = "node_modules";
/** It fakes Help's answers, which Help would otherwise repeat as true. */
const HELP_TEST = path.join("test", "help.test.tsx");

function listFilesIn(site: string, folder: string): string[] {
  return readdirSync(path.join(site, folder), { recursive: true }).map((file) =>
    path.join(folder, String(file)),
  );
}

export function readSiteTests(site: string): SourceFile[] {
  return TEST_FOLDERS.flatMap((folder) => listFilesIn(site, folder))
    .filter((file) => TEST_FILE.test(file))
    .filter((file) => !file.split(path.sep).includes(INSTALLED_PACKAGES))
    .filter((file) => file !== HELP_TEST)
    .sort()
    .map((file) => ({
      path: file,
      text: readFileSync(path.join(site, file), "utf8"),
    }));
}
