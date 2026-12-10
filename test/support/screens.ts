import { page } from "vitest/browser";

export function usePhoneScreen(): Promise<void> {
  return page.viewport(360, 740);
}

export function useComputerScreen(): Promise<void> {
  return page.viewport(1280, 800);
}
