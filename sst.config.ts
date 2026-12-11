/// <reference path="./.sst/platform/config.d.ts" />

const AWS_REGION = "us-east-1";
const SHARED_STAGE = "dev";

export default $config({
  app(input) {
    if (input.stage !== SHARED_STAGE) {
      throw new Error(`The only stage is ${SHARED_STAGE}, not ${input.stage}`);
    }
    return {
      name: "go-game-fe",
      home: "aws",
      removal: "retain",
      providers: { aws: { region: AWS_REGION } },
    };
  },

  async run() {
    function published(service: "players" | "gameplay", name: string) {
      return aws.ssm.getParameterOutput({
        name: `/go-game/${$app.stage}/${service}/${name}`,
      }).insecureValue;
    }

    function withoutTrailingSlash(url: string): string {
      return url.replace(/\/$/, "");
    }

    const site = new sst.aws.StaticSite("Site", {
      build: { command: "pnpm build", output: "dist" },
      environment: {
        VITE_PLAYERS_API_URL: published("players", "api-url").apply(
          withoutTrailingSlash,
        ),
        VITE_GAMEPLAY_API_URL: published("gameplay", "api-url").apply(
          withoutTrailingSlash,
        ),
        VITE_GAMEPLAY_WEBSOCKET_URL: published("gameplay", "websocket-url"),
        VITE_NOTIFICATION_PUBLIC_KEY: published(
          "gameplay",
          "notification-public-key",
        ),
        VITE_USER_POOL_ID: published("players", "user-pool-id"),
        VITE_WEB_CLIENT_ID: published("players", "web-client-id"),
      },
    });

    new aws.ssm.Parameter("Published-url", {
      name: `/go-game/${$app.stage}/web/url`,
      type: "String",
      value: site.url,
    });
  },
});
