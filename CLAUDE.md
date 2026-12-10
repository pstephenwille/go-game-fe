# go-game-fe

The website where people sign up, challenge a friend and play Go. A React app built with Vite, TanStack Router and Query, HeroUI and Amplify, served from S3 and CloudFront.

## Setup

- Once per clone: `claude plugin install core@go-game-org-ai --scope project`
- `pnpm install`. GitHub Packages needs a classic token with `read:packages` in `~/.npmrc`.
- `pnpm sst install --stage dev` downloads the types `pnpm check` needs.
- `pnpm playwright install chromium` downloads the browser the tests run in.

## Commands

- Lint and typecheck: `pnpm check`
- Test: `pnpm test`
- Run locally against the `dev` services: `scripts/use-dev-services.sh` once, then `pnpm dev`
- Deploy: merging to `master` deploys the shared `dev` stage.

## Domain

Terms, decisions and contracts come from `@pstephenwille/go-game-domain`. For a term, use the `domain` MCP server; read decisions in `node_modules/@pstephenwille/go-game-domain/docs/adr/`.

## Boundaries

- Requests and events follow the contracts in `node_modules/@pstephenwille/go-game-domain/contracts/`. The tests' fakes check both sides against them.
- The rules of Go live in `@pstephenwille/go-game-engine`, not here. The engine checks a Placement before it is sent, but Gameplay's answer is final (ADR 0003).
- List each new dependency under `optimizeDeps.include` in `vitest.config.ts`. Otherwise Vite reloads the page during a test and React breaks.
