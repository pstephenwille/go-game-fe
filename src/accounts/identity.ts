import { fetchAuthSession } from "aws-amplify/auth";

async function readIdentityToken() {
  const { tokens } = await fetchAuthSession();
  return tokens?.idToken;
}

export async function identityToken(): Promise<string> {
  const token = await readIdentityToken();
  if (!token) throw new Error("No one is signed in");
  return token.toString();
}

interface SignedInPlayer {
  playerId: string;
  email: string;
}

/** None when no one is signed in. */
export async function readSignedInPlayer(): Promise<
  SignedInPlayer | undefined
> {
  const token = await readIdentityToken();
  if (!token) return undefined;
  const { playerId, email } = token.payload;
  if (typeof playerId !== "string") {
    throw new Error("The identity token has no Player id");
  }
  if (typeof email !== "string") {
    throw new Error("The identity token has no email");
  }
  return { playerId, email };
}
