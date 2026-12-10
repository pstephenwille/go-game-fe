# Tasks

Each behavior is built test-first: one failing test, then the code that passes it.

## 1. Let browsers call the APIs

- [x] 1.1 Fix the preflight check in `go-game-players`; verify its deployed test
- [x] 1.2 Fix the preflight check in `go-game-gameplay`; verify its deployed test

## 2. Pages

- [ ] 2.1 Replace the old code with a scaffold, CLAUDE.md and CI; verify CI passes
- [x] 2.2 Sign in, sign up and sign out; verify a test that a signed-out visitor sees the sign-in screen and stays on the same address
- [x] 2.3 Create a Challenge and wait for the opponent; verify a test for each scenario under "Challenge a friend"
- [x] 2.4 Accept a Challenge; verify a test for each scenario under "Accept a Challenge"
- [x] 2.5 Show a Game and place a Stone; verify a test for each scenario under "Show a Game" and "Place a Stone"
- [x] 2.6 Show Stones live and reconnect; verify a test for each scenario under "Show Stones live"

## 3. Deploy

- [x] 3.1 Define the infrastructure in SST; verify the typecheck passes
- [ ] 3.2 Write the deploy role's policy files and script; verify the user has created the role
- [ ] 3.3 Deploy to `dev` on merge to `master`; verify the site loads and a link to a Game opens the app

## 4. The done test

- [ ] 4.1 Write the two-player test; verify it passes against `dev`
- [ ] 4.2 Run it after each deploy here and once a day; verify a run of each
- [ ] 4.3 Run it after Players' and Gameplay's deploys; verify a run from each
- [ ] 4.4 The user signs up with a real email address; verify both scenarios under "Create an account" in Players' `player-identity` spec

## Workflow follow-up

- Link this change from go-game-fe issue #1, and close the issue after 4.4.
- Update the plan in `go-game-domain` to say how backend deploys run the test, and close its slice 0 issue.
- Archive the change.
