import { createContext, useContext } from "react";
import type { Services } from "../services/services.ts";

export type Account =
  | { status: "loading" }
  | { status: "visitor" }
  | { status: "player"; services: Services };

export const AccountContext = createContext<Account>({ status: "loading" });

export function useAccount(): Account {
  return useContext(AccountContext);
}
