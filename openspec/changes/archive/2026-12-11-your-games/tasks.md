# Tasks

Each behavior is built test first. Needs `GET /games` deployed by `go-game-gameplay`.

## 1. The list

- [x] 1.1 List Games and open one; tests cover each scenario
- [x] 1.2 Put them in order; a test covers it

## 2. Around it

- [x] 2.1 Offer Your Games in the menu; tests cover each scenario
- [x] 2.2 Invite a Player without a name to choose one; tests cover each scenario

## 3. Integration

- [x] 3.1 Return to the Game from the list in the two-player test; it passes against a local build
- [x] 3.2 Run `pnpm check` and `pnpm test`; both pass

## Workflow follow-up

- Merge, and confirm the two-player test passes on the deployed site.
- Add phone and computer screenshots to go-game-domain#20, then close it.
