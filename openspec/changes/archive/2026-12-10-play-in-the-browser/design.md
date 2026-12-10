# Design

## Context

See proposal.md for motivation. Players' and Gameplay's contracts are in `@pstephenwille/go-game-domain` 0.3.1. Both services publish their addresses as SSM parameters. The engine package already runs in Chromium.

## Goals / Non-Goals

**Goals:**

- Two people can go from a link to a Game, and see each other's Stones.
- A failure anywhere in the stack shows up in one test.

**Non-Goals:**

- Captures, Pass, Resignation, scoring, history and quick play.
- A custom domain, Google sign-in, and a finished visual design.
- The note about dead Stones that ADR 0001 asks for. It comes with Pass, which is when it first matters.

## Decisions

### The browser's preflight check is let through

Before calling an API, a browser sends an `OPTIONS` request without a token. On 2026-12-10 both APIs answered it with 401, because their token check covers every method. Each API will route only `GET` and `POST`, leaving API Gateway to answer `OPTIONS` itself. Each service's deployed test gains a case for it.

### A static site on CloudFront

SST builds the app and serves it from S3 and CloudFront. At deploy time, the services' addresses and the web client's id are read from SSM and built into the site; none of them is secret. Unknown paths return the app, so links to a Challenge or a Game work.

The address is CloudFront's own. `free-go-game.site` still points at the old site, and can move later.

### Amplify's sign-in screens

Amplify's ready-made component provides sign-up, the emailed code, sign-in and forgotten passwords. It appears in place of the page, so someone opening a Challenge's link while signed out lands on that Challenge after signing in.

Alternative rejected for now: building the same forms in HeroUI. It would look more consistent, but takes much longer and proves nothing new about the stack.

### How the Challenge page knows what to show

| Players' answer       | The page shows                                             |
| --------------------- | ---------------------------------------------------------- |
| Pending Challenge     | The link to share, checking every 2 seconds for acceptance |
| Accepted Challenge    | The Game                                                   |
| `not-your-challenge`  | An Accept button                                           |
| `challenge-not-found` | That there is no such Challenge                            |

A third person also gets the Accept button, and is told that the Challenge is taken when they press it.

### Keeping a Game up to date

The page connects to the WebSocket first and then reads the Game Record. A Stone is added only if its move number is next. An earlier one is ignored, and a gap means reading the Game Record again.

API Gateway closes connections after 10 idle minutes. When one closes, the page reconnects with a fresh token and reads the Game Record again, waiting longer after each failure, up to 10 seconds.

A new Game may take a moment to appear, so `game-not-found` is retried for 30 seconds before the page says there is no such Game.

### The Board is made of buttons

Each Point is a button with a spoken label, such as "Column 5, row 5, empty". That makes the Board work with a keyboard and screen readers, and lets tests find Points the way people do.

### The two-player test can be run by every repo

The test is a reusable GitHub workflow in this repo, which Players and Gameplay call after deploying. It signs in two temporary accounts and deletes them at the end.

This replaces the GitHub App in the plan. The test runs in the caller's workflow, under the AWS role it already has, so there is no extra credential to create. A failure also shows up on the deploy that caused it. The two-player test has its own `package.json` with no private packages, so any repo can install it.

### How it is tested

- **Browser:** Vitest in Chromium, with the real engine. Both services are faked, and the faked responses and events are checked against the contracts.
- **Two-player:** Playwright, with two separate browser sessions, against `dev`.
- **By hand:** signing up with a real email address, once. This closes the check moved here from slice 5.

### Tooling

Biome, TypeScript 7, Vitest 5 and SST 4, as in the other repos.

## Risks / Trade-offs

- [A reusable workflow may not get the caller's AWS role] → Proven by the first Players deploy that calls it. If it fails, use the GitHub App.
- [The two-player test can fail a backend deploy for a frontend bug] → Accepted: the skeleton is one path, and any break in it matters.
- [GitHub stops daily runs in a public repo after 60 days without activity] → Any commit starts them again.
- [Cognito's built-in email allows only about 50 messages a day] → Enough for `dev`. The two-player test sends none.
- [Each run leaves its Challenge and Game in the tables] → Accepted, as in slices 5 and 6.
- [Surrounded Stones stay on the Board] → Known until captures are added to the engine.

## Migration Plan

1. Merge and deploy the preflight fixes in Players and Gameplay.
2. The user creates this repo's deploy role with a script.
3. Merging to `master` deploys the site.
4. Put the site's address in the two-player test, then have Players and Gameplay call it.

To roll back, revert the commit and merge.
