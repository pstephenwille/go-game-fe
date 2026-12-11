import { Authenticator } from "@aws-amplify/ui-react";
import "@aws-amplify/ui-react/styles.css";
import type { ReactNode } from "react";
import { Message } from "../message.tsx";
import { ServicesContext } from "../services/services.ts";
import { useAccount } from "./account.ts";

interface RequireSignInProps {
  children: ReactNode;
}

export function RequireSignIn({ children }: RequireSignInProps) {
  const account = useAccount();
  if (account.status === "loading") return <Message>Loading…</Message>;
  if (account.status === "visitor") {
    return (
      <div className="w-full">
        <Authenticator loginMechanisms={["email"]} />
      </div>
    );
  }
  return <ServicesContext value={account.services}>{children}</ServicesContext>;
}
