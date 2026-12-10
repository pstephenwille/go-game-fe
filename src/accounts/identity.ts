import { fetchAuthSession } from "aws-amplify/auth";

async function readIdentityToken() {
  const { tokens } = await fetchAuthSession();
  if (!tokens?.idToken) throw new Error("No one is signed in");
  return tokens.idToken;
}

export async function identityToken(): Promise<string> {
  return (await readIdentityToken()).toString();
}

export async function readPlayerId(): Promise<string> {
  const { playerId } = (await readIdentityToken()).payload;
  if (typeof playerId !== "string") {
    throw new Error("The identity token has no Player id");
  }
  return playerId;
}
