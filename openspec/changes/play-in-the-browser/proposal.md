# Proposal

## Why

Players and Gameplay work on `dev`, but there is no way to use them without writing code. This change builds the pages that take two people from signing up to seeing each other's Stones. Its two-browser test is what completes the walking skeleton.

## What Changes

- Sign up and sign in with an email address.
- Challenge a friend with a link, and accept a Challenge from one.
- Show the Board, place Stones on it, and show the opponent's Stones as they arrive.
- Check each Placement with the rules engine in the browser before sending it.
- Deploy the site to `dev` on merge.
- Run a two-player test in real browsers after every deploy of this repo, Players or Gameplay, and once a day.
- **BREAKING**: remove Google sign-in. It used an older user pool, which the new services don't accept.
- **BREAKING**: remove the Serverless deploy, its `prod` step and the empty pages. The old `go-game-web-dev` site stays up.

## Capabilities

### New Capabilities

- `accounts`: signing up, signing in and signing out.
- `challenges`: challenging a friend with a link, and accepting.
- `play`: showing a Game, placing Stones and seeing the opponent's.

### Modified Capabilities

None.

## Impact

- `go-game-fe`: pages, infrastructure, tests, CI and deploy are replaced. TanStack Router and Query, HeroUI, Tailwind and Amplify stay.
- `go-game-players` and `go-game-gameplay`: both APIs reject the check a browser makes before calling them, so no page can use them yet. Each gets a fix, and then runs the two-player test after its deploys.
- `go-game-domain`: no contract changes.
- AWS: a new deploy role, which the user creates.
