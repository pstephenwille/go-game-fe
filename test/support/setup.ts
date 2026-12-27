import "../../src/styles.css";
import { afterEach, vi } from "vitest";
import { cleanup } from "vitest-browser-react";

/** A page left open could redraw after its test ended, and mutation testing then runs every test for the code it used. */
afterEach(async () => {
  await cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});
