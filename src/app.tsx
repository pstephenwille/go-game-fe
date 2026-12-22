import { signOut } from "aws-amplify/auth";
import { useState } from "react";
import { useSignedInAccount } from "./accounts/use-signed-in-account.ts";
import { createAppRouter, Pages } from "./pages.tsx";
import { createHelp } from "./services/help.ts";
import type { Settings } from "./settings.ts";

const router = createAppRouter();

interface AppProps {
  settings: Settings;
}

export function App({ settings }: AppProps) {
  const account = useSignedInAccount(settings);
  const [help] = useState(() => createHelp(settings.helpApiUrl));
  return (
    <Pages
      router={router}
      account={account}
      help={help}
      signOut={() => void signOut()}
    />
  );
}
