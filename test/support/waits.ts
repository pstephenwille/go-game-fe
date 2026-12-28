import { vi } from "vitest";

/** Makes every wait of the site end at once, such as those between tries of a request. */
export function skipWaits(): void {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  vi.setTimerTickMode("nextTimerAsync");
}

export function stopSkippingWaits(): void {
  vi.useRealTimers();
}
