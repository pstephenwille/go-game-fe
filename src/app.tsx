import { signOut } from "aws-amplify/auth";
import { useSignedInAccount } from "./accounts/use-signed-in-account.ts";
import { createAppRouter, Pages } from "./pages.tsx";
import type { Settings } from "./settings.ts";

const router = createAppRouter();

interface AppProps {
  settings: Settings;
}

export function App({ settings }: AppProps) {
  const account = useSignedInAccount(settings);
  return (
    <Pages router={router} account={account} signOut={() => void signOut()} />
  );
}
