import path from "node:path";
import { readSiteTests } from "./site-tests.ts";
import { writeHelpText } from "./write-help-text.ts";

const [folder] = process.argv.slice(2);
if (!folder) throw new Error("Usage: write-help-text-cli.ts <folder>");

writeHelpText(readSiteTests(path.resolve(import.meta.dirname, "..")), folder);
