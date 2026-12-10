import type { ResourcesConfig } from "aws-amplify";

export interface Settings {
  playersApiUrl: string;
  gameplayApiUrl: string;
  gameplayWebsocketUrl: string;
  userPoolId: string;
  webClientId: string;
}

export function amplifySettings({
  userPoolId,
  webClientId,
}: Pick<Settings, "userPoolId" | "webClientId">): ResourcesConfig {
  return {
    Auth: {
      Cognito: {
        userPoolId,
        userPoolClientId: webClientId,
        loginWith: { email: true },
        signUpVerificationMethod: "code",
      },
    },
  };
}
