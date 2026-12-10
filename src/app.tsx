import { useEffect, useState } from "react";
import { identityToken, readPlayerId } from "./accounts/identity.ts";
import { RequireSignIn } from "./accounts/require-sign-in.tsx";
import { Message } from "./message.tsx";
import { createAppRouter, Pages } from "./pages.tsx";
import { createServices, type Services } from "./services/services.ts";
import type { Settings } from "./settings.ts";

const router = createAppRouter();

interface AppProps {
  settings: Settings;
}

export function App({ settings }: AppProps) {
  return (
    <RequireSignIn>
      {(signOut) => <SignedInApp settings={settings} signOut={signOut} />}
    </RequireSignIn>
  );
}

interface SignedInAppProps extends AppProps {
  signOut: () => void;
}

function SignedInApp({ settings, signOut }: SignedInAppProps) {
  const [services, setServices] = useState<Services>();
  const [failure, setFailure] = useState<unknown>();

  useEffect(() => {
    readPlayerId().then(
      (playerId) =>
        setServices(createServices(settings, { playerId, identityToken })),
      setFailure,
    );
  }, [settings]);

  if (failure) throw failure;
  if (!services) return <Message>Loading…</Message>;
  return <Pages router={router} services={services} signOut={signOut} />;
}
