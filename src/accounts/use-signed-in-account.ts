import { Hub } from "aws-amplify/utils";
import { useEffect, useState } from "react";
import { createServices } from "../services/services.ts";
import type { Settings } from "../settings.ts";
import type { Account } from "./account.ts";
import { identityToken, readSignedInPlayer } from "./identity.ts";

const NETWORK_ERROR = "NetworkError";

interface SignedInAccount {
  account: Account;
  /** Whether the browser has a sign-in that could not be read, such as while offline. */
  hasFailed: boolean;
}

export function useSignedInAccount(settings: Settings): SignedInAccount {
  const [account, setAccount] = useState<Account>({ status: "loading" });
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    const becomeVisitor = () => setAccount({ status: "visitor" });

    function reportFailure(error: unknown): void {
      console.error(error);
      setHasFailed(true);
    }

    async function readAccount(): Promise<void> {
      const player = await readSignedInPlayer();
      if (!player) return becomeVisitor();
      const services = createServices(settings, { ...player, identityToken });
      setAccount({ status: "player", services });
    }

    const stopListening = Hub.listen("auth", ({ payload }) => {
      if (payload.event === "signedIn") readAccount().catch(reportFailure);
      if (payload.event === "signedOut") becomeVisitor();
      if (payload.event === "tokenRefresh_failure") {
        const isOffline = payload.data.error?.name === NETWORK_ERROR;
        if (!isOffline) becomeVisitor();
      }
    });
    readAccount().catch(reportFailure);
    return stopListening;
  }, [settings]);

  return { account, hasFailed };
}
