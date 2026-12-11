import { Hub } from "aws-amplify/utils";
import { useEffect, useState } from "react";
import { createServices } from "../services/services.ts";
import type { Settings } from "../settings.ts";
import type { Account } from "./account.ts";
import { identityToken, readSignedInPlayer } from "./identity.ts";

const NETWORK_ERROR = "NetworkError";

export function useSignedInAccount(settings: Settings): Account {
  const [account, setAccount] = useState<Account>({ status: "loading" });
  const [failure, setFailure] = useState<unknown>();

  useEffect(() => {
    const becomeVisitor = () => setAccount({ status: "visitor" });

    async function readAccount(): Promise<void> {
      const player = await readSignedInPlayer();
      if (!player) return becomeVisitor();
      const services = createServices(settings, { ...player, identityToken });
      setAccount({ status: "player", services });
    }

    const stopListening = Hub.listen("auth", ({ payload }) => {
      if (payload.event === "signedIn") readAccount().catch(setFailure);
      if (payload.event === "signedOut") becomeVisitor();
      if (payload.event === "tokenRefresh_failure") {
        const isOffline = payload.data.error?.name === NETWORK_ERROR;
        if (!isOffline) becomeVisitor();
      }
    });
    readAccount().catch(setFailure);
    return stopListening;
  }, [settings]);

  if (failure) throw failure;
  return account;
}
