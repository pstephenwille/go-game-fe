import { createMemoryHistory } from "@tanstack/react-router";
import { type Mock, vi } from "vitest";
import { render } from "vitest-browser-react";
import { createAppRouter, Pages } from "../../src/pages.tsx";
import { createServices } from "../../src/services/services.ts";
import { FAKE_SETTINGS } from "./fake-services.ts";

export async function openPage(
  path: string,
  playerId: string = crypto.randomUUID(),
): Promise<{ path(): string; signOut: Mock<() => void> }> {
  const services = createServices(FAKE_SETTINGS, {
    playerId,
    identityToken: async () => "identity-token",
  });
  const router = createAppRouter(
    createMemoryHistory({ initialEntries: [path] }),
  );
  const signOut = vi.fn<() => void>();
  await render(<Pages router={router} services={services} signOut={signOut} />);
  return { path: () => router.state.location.pathname, signOut };
}
