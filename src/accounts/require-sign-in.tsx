import { Authenticator } from "@aws-amplify/ui-react";
import "@aws-amplify/ui-react/styles.css";
import type { ReactNode } from "react";

interface RequireSignInProps {
  children: (signOut: () => void) => ReactNode;
}

export function RequireSignIn({ children }: RequireSignInProps) {
  return (
    <Authenticator loginMechanisms={["email"]} variation="modal">
      {({ signOut }) => <>{children(() => signOut?.())}</>}
    </Authenticator>
  );
}
