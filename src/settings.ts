import type { ResourcesConfig } from "aws-amplify";

export interface Settings {
  playersApiUrl: string;
  gameplayApiUrl: string;
  gameplayWebsocketUrl: string;
  helpApiUrl: string;
  userPoolId: string;
  webClientId: string;
  notificationPublicKey: string;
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

function requiredSetting(name: string): string {
  const value = import.meta.env[name];
  if (!value) throw new Error(`The site was built without ${name}`);
  return value;
}

export function readSettings(): Settings {
  return {
    playersApiUrl: requiredSetting("VITE_PLAYERS_API_URL"),
    gameplayApiUrl: requiredSetting("VITE_GAMEPLAY_API_URL"),
    gameplayWebsocketUrl: requiredSetting("VITE_GAMEPLAY_WEBSOCKET_URL"),
    helpApiUrl: requiredSetting("VITE_HELP_API_URL"),
    userPoolId: requiredSetting("VITE_USER_POOL_ID"),
    webClientId: requiredSetting("VITE_WEB_CLIENT_ID"),
    notificationPublicKey: requiredSetting("VITE_NOTIFICATION_PUBLIC_KEY"),
  };
}
