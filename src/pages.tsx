import { Button } from "@heroui/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  Link,
  Outlet,
  type RouterHistory,
  RouterProvider,
} from "@tanstack/react-router";
import { useState } from "react";
import { ChallengePage } from "./challenges/challenge-page.tsx";
import { HomePage } from "./challenges/home-page.tsx";
import { GamePage } from "./game/game-page.tsx";
import { Message } from "./message.tsx";
import { type Services, ServicesContext } from "./services/services.ts";

interface RouterContext {
  signOut: () => void;
}

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: Layout,
  notFoundComponent: () => <Message>There is no such page.</Message>,
});

const routeTree = rootRoute.addChildren([
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: HomePage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/challenges/$challengeId",
    component: ChallengePage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/games/$gameId",
    component: GamePage,
  }),
]);

function Layout() {
  const { signOut } = rootRoute.useRouteContext();
  return (
    <>
      <header className="flex items-center justify-between border-b border-border px-6 py-3">
        <Link to="/" className="text-xl font-bold">
          Go
        </Link>
        <Button variant="ghost" onPress={signOut}>
          Sign out
        </Button>
      </header>
      <main className="mx-auto flex max-w-2xl flex-col items-start gap-6 p-6">
        <Outlet />
      </main>
    </>
  );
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
  services: Services;
  signOut: () => void;
}

export function Pages({ router, services, signOut }: PagesProps) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <ServicesContext value={services}>
        <RouterProvider router={router} context={{ signOut }} />
      </ServicesContext>
    </QueryClientProvider>
  );
}
