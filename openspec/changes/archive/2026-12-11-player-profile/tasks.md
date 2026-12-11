# Tasks

Each behavior is built test first. Needs `player-names` deployed by `go-game-players`.

## 1. Profile

- [x] 1.1 Open Profile from the menu and show the Player's email and name; tests cover each scenario
- [x] 1.2 Choose a name; tests cover each scenario

## 2. Opponent

- [x] 2.1 Show the opponent's name beside the Board; tests cover each scenario
- [x] 2.2 Use it in every message that mentions the opponent; tests cover each scenario
- [x] 2.3 Update the wording of the `play` spec's existing scenarios to match

## 3. Integration

- [x] 3.1 Choose a name in the two-player test, and see both it and "your friend"; it passes against a local build
- [x] 3.2 Run `pnpm check` and `pnpm test`; both pass

## Workflow follow-up

- Merge, and confirm the two-player test passes on the deployed site.
- Add phone and computer screenshots to go-game-domain#21, then close it.
