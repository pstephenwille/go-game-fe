import { createMemoryHistory } from "@tanstack/react-router";
import { type Mock, vi } from "vitest";
import { render } from "vitest-browser-react";
import type { Account } from "../../src/accounts/account.ts";
import { createAppRouter, Pages } from "../../src/pages.tsx";
import { createHelp } from "../../src/services/help.ts";
import { createServices } from "../../src/services/services.ts";
import { FAKE_SETTINGS } from "./fake-services.ts";

interface OpenedPage {
  path(): string;
  goBack(): void;
  /** Opens another address in the same tab, as choosing a link in a message does. */
  visit(path: string): void;
  signOut: Mock<() => void>;
  become(account: Account): Promise<void>;
}

export const LOADING: Account = { status: "loading" };
export const VISITOR: Account = { status: "visitor" };

export function player(playerId: string = crypto.randomUUID()): Account {
  const services = createServices(FAKE_SETTINGS, {
    playerId,
    email: "player@example.com",
    identityToken: async () => "identity-token",
  });
  return { status: "player", services };
}

export function openPage(path: string, playerId?: string): Promise<OpenedPage> {
  return openPageAs(player(playerId), path);
}

export async function openPageAs(
  account: Account,
  path: string,
): Promise<OpenedPage> {
  const router = createAppRouter(
    createMemoryHistory({ initialEntries: [path] }),
  );
  const signOut = vi.fn<() => void>();
  const pagesFor = (current: Account) => (
    <Pages
      router={router}
      account={current}
      help={createHelp(FAKE_SETTINGS.helpApiUrl)}
      signOut={signOut}
    />
  );
  const { rerender } = await render(pagesFor(account));
  return {
    path: () => router.state.location.pathname,
    goBack: () => router.history.back(),
    visit: (visited) => router.history.push(visited),
    signOut,
    become: (current) => rerender(pagesFor(current)),
  };
}
