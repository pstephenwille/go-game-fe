/// <reference path="./.sst/platform/config.d.ts" />

const AWS_REGION = "us-east-1";
const SHARED_STAGE = "dev";
/** swille.site's DNS stays at Namecheap, so its records are added there by hand. */
const SITE_DOMAIN = "go.swille.site";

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
    function published(
      service: "players" | "gameplay" | "help-bot" | "web",
      name: string,
    ) {
      return aws.ssm.getParameterOutput({
        name: `/go-game/${$app.stage}/${service}/${name}`,
      }).insecureValue;
    }

    function withoutTrailingSlash(url: string): string {
      return url.replace(/\/$/, "");
    }

    const { contentSecurityPolicy, REFERRER_POLICY } = await import(
      "./infra/security-headers.ts"
    );
    const playersApiUrl = published("players", "api-url").apply(
      withoutTrailingSlash,
    );
    const gameplayApiUrl = published("gameplay", "api-url").apply(
      withoutTrailingSlash,
    );
    const gameplayWebsocketUrl = published("gameplay", "websocket-url");
    const helpApiUrl = published("help-bot", "api-url").apply(
      withoutTrailingSlash,
    );

    const securityHeaders = new aws.cloudfront.ResponseHeadersPolicy(
      "SecurityHeaders",
      {
        name: `${$app.name}-${$app.stage}-security-headers`,
        securityHeadersConfig: {
          contentSecurityPolicy: {
            contentSecurityPolicy: $resolve([
              playersApiUrl,
              gameplayApiUrl,
              gameplayWebsocketUrl,
              helpApiUrl,
            ]).apply(contentSecurityPolicy),
            override: true,
          },
          contentTypeOptions: { override: true },
          referrerPolicy: { referrerPolicy: REFERRER_POLICY, override: true },
          frameOptions: { frameOption: "DENY", override: true },
        },
      },
    );

    const site = new sst.aws.StaticSite("Site", {
      domain: {
        name: SITE_DOMAIN,
        dns: false,
        cert: published("web", "certificate-arn"),
      },
      build: { command: "pnpm build", output: "dist" },
      transform: {
        cdn: (cdn) => {
          cdn.defaultCacheBehavior = $output(cdn.defaultCacheBehavior).apply(
            (behavior) => ({
              ...behavior,
              responseHeadersPolicyId: securityHeaders.id,
            }),
          );
        },
      },
      environment: {
        VITE_PLAYERS_API_URL: playersApiUrl,
        VITE_GAMEPLAY_API_URL: gameplayApiUrl,
        VITE_GAMEPLAY_WEBSOCKET_URL: gameplayWebsocketUrl,
        VITE_HELP_API_URL: helpApiUrl,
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
