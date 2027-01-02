import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  Link,
  Navigate,
  Outlet,
  type RouterHistory,
  RouterProvider,
  useNavigate,
} from "@tanstack/react-router";
import { useState } from "react";
import {
  type Account,
  AccountContext,
  useAccount,
} from "./accounts/account.ts";
import { RequireSignIn } from "./accounts/require-sign-in.tsx";
import { ChallengePage } from "./challenges/challenge-page.tsx";
import { NewChallengePage } from "./challenges/new-challenge-page.tsx";
import { GamePage } from "./game/game-page.tsx";
import goTitleIcon from "./go-title-icon.svg?no-inline";
import { LandingPage } from "./landing/landing-page.tsx";
import { LessonPage } from "./lesson/lesson-page.tsx";
import { Message } from "./message.tsx";
import { NavMenu } from "./nav-menu.tsx";
import type { BrowserNotifications } from "./notifications/browser-notifications.ts";
import { useResumedNotifications } from "./notifications/use-notifications.ts";
import { ProfilePage } from "./profile/profile-page.tsx";
import { type Help, HelpContext } from "./services/help.ts";
import { YourGamesPage } from "./your-games/your-games-page.tsx";

const PAUSING_PATIENCE_MILLISECONDS = 2000;

interface RouterContext {
  signOut: () => void;
}

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: Layout,
  notFoundComponent: () => <Message>There is no such page.</Message>,
});

const playersOnlyRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "players-only",
  component: () => (
    <RequireSignIn>
      <Outlet />
    </RequireSignIn>
  ),
});

const routeTree = rootRoute.addChildren([
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: Home,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/learn",
    component: LessonPage,
  }),
  playersOnlyRoute.addChildren([
    createRoute({
      getParentRoute: () => playersOnlyRoute,
      path: "/sign-in",
      component: GoToYourGames,
    }),
    createRoute({
      getParentRoute: () => playersOnlyRoute,
      path: "/games",
      component: YourGamesPage,
    }),
    createRoute({
      getParentRoute: () => playersOnlyRoute,
      path: "/challenges/new",
      component: NewChallengePage,
    }),
    createRoute({
      getParentRoute: () => playersOnlyRoute,
      path: "/challenges/$challengeId",
      component: ChallengePage,
    }),
    createRoute({
      getParentRoute: () => playersOnlyRoute,
      path: "/games/$gameId",
      component: GamePage,
    }),
    createRoute({
      getParentRoute: () => playersOnlyRoute,
      path: "/profile",
      component: ProfilePage,
    }),
  ]),
]);

/** Waits for the account, as each Player has their own practice Board. */
function Home() {
  const { status } = useAccount();
  if (status === "loading") return <Message>Loading…</Message>;
  return <LandingPage />;
}

function GoToYourGames() {
  return <Navigate to="/games" replace />;
}

function Layout() {
  const { signOut } = rootRoute.useRouteContext();
  const account = useAccount();
  const navigate = useNavigate();
  useResumedNotifications(
    account.status === "player" ? account.services.notifications : undefined,
  );

  async function leave() {
    if (account.status === "player") {
      await pauseNotifications(account.services.notifications);
    }
    void navigate({ to: "/" });
    signOut();
  }

  return (
    <>
      <header className="flex items-center justify-between border-b border-border bg-surface py-2 pr-1 pl-3 sm:px-8">
        <Link
          to="/"
          aria-label="Go"
          className="block size-14 bg-cover"
          style={{ backgroundImage: `url("${goTitleIcon}")` }}
        />
        <NavMenu signOut={() => void leave()} />
      </header>
      <main className="mx-auto flex max-w-5xl flex-col items-start gap-6 px-3 py-6 sm:px-8 sm:py-10">
        <Outlet />
      </main>
    </>
  );
}

/** Never keeps a Player from signing out, as the browser's own part is done first. */
async function pauseNotifications(
  notifications: BrowserNotifications,
): Promise<void> {
  const patience = new Promise((resolve) =>
    setTimeout(resolve, PAUSING_PATIENCE_MILLISECONDS),
  );
  await Promise.race([
    notifications.pauseUntilNextSignIn().catch((error) => console.error(error)),
    patience,
  ]);
}

export function createAppRouter(history?: RouterHistory) {
  return createRouter({
    routeTree,
    history,
    context: { signOut: () => undefined },
  });
}

type AppRouter = ReturnType<typeof createAppRouter>;

declare module "@tanstack/react-router" {
  interface Register {
    router: AppRouter;
  }
}

interface PagesProps {
  router: AppRouter;
  account: Account;
  help: Help;
  signOut: () => void;
}

export function Pages({ account, ...rest }: PagesProps) {
  return <AccountPages key={keyOf(account)} account={account} {...rest} />;
}

function AccountPages({ router, account, help, signOut }: PagesProps) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <AccountContext value={account}>
        <HelpContext value={help}>
          <RouterProvider router={router} context={{ signOut }} />
        </HelpContext>
      </AccountContext>
    </QueryClientProvider>
  );
}

/** Redraws the pages for each account, so none sees what another has loaded. */
function keyOf(account: Account): string {
  return account.status === "player"
    ? account.services.playerId
    : account.status;
}
