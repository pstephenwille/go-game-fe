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
- Text for Help: `help-text/` turns the tests in `test/` and `e2e/` into plain English, which each deploy uploads for Help to learn the site from (go-game-domain ADR 0016). To read it, run `node help-text/write-help-text-cli.ts <folder>`. To test only that, run `pnpm test:help-text`.
- Mutation check: runs only on GitHub, on each pull request, because it breaks the changed files in place. It tries at most 40 small breaks in the lines you changed in `src/` and `public/`, for at most 5 minutes, and blocks the merge if the tests miss one. For each one it lists, add a test, or an exception with its reason to `mutation-testing.json` if the break makes no difference (go-game-org-ai ADR 0004). It can miss a gap, so passing doesn't mean that every line is tested.
- Merging: GitHub refuses to merge or push to `master` until `check` and `changed-mutants` have passed on that commit. Upgrades record them as statuses, because GitHub doesn't count the checks they start (go-game-org-ai ADR 0002).
- Mutation score: `mutation-score.yml` keeps the score of all of `src/` and `public/` current after each Deploy run, on the `mutation-score` branch (go-game-org-ai ADR 0005). It tries only what changed since the last score. To try everything again, start it by hand with `every-mutant`. Its log lists what the tests miss. Nothing waits for it. Never edit or delete that branch.
- Unfinished work: a skipped test, or a function marked `Unfinished: <url>`, may merge only with the full URL of an open issue in a block comment directly above it. To check before pushing, run `node ../go-game-org-ai/mutation-checks/src/check-unfinished-work-cli.ts`.
- Run locally against the `dev` services: `scripts/use-dev-services.sh` once, then `pnpm dev`
- Deploy: merging to `master` deploys the shared `dev` stage to https://go.swille.site, then runs the two-player test.
- Two-player test: `e2e/` plays a Game on the deployed site in two browsers. It runs after every deploy here, in `go-game-players` and in `go-game-gameplay`, and once a month. To try a local copy of the site, run `pnpm build && pnpm vite preview`, then `SITE_URL=http://localhost:4173 pnpm test` in `e2e`.

## Domain

Terms, decisions and contracts come from `@pstephenwille/go-game-domain`. For a term, use the `domain` MCP server; read decisions in `node_modules/@pstephenwille/go-game-domain/docs/adr/`.

## Boundaries

- Requests and events follow the contracts in `node_modules/@pstephenwille/go-game-domain/contracts/`. The tests' fakes check both sides against them.
- New versions of the shared packages install themselves: publishing one starts `upgrade-shared-packages.yml`, which merges and deploys it if the checks pass, and opens an issue if they don't.
- The rules of Go live in `@pstephenwille/go-game-engine`, not here. The engine checks a Placement before it is sent, but Gameplay's answer is final (ADR 0003).
- List each new dependency under `optimizeDeps.include` in `vitest.config.ts`. Otherwise Vite reloads the page during a test and React breaks.
