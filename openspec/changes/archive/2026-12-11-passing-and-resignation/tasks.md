# Tasks

Each behavior is built test first.

## 1. Missing tests

Each new test must fail when its guard is removed.

- [x] 1.1 A double-click sends one Placement
- [x] 1.2 An outdated read removes no Stones, and the page connects before reading

## 2. Following

- [x] 2.1 Upgrade the engine and domain packages; follow Moves of any kind; the existing tests pass

## 3. Passing

- [x] 3.1 Pass, with the reminder; tests cover each scenario
- [x] 3.2 Tell the opponent; a test covers it

## 4. Resigning

- [x] 4.1 Resign after confirming; tests cover each scenario
- [x] 4.2 Tell the opponent; a test covers it

## 5. Game End

- [x] 5.1 Show that the Game has ended and allow no Moves; tests cover each scenario

## 6. Integration

- [x] 6.1 Play to a Game End by Passes in the two-player test; it passes against a local build
- [x] 6.2 Run `pnpm check` and `pnpm test`; both pass

## Workflow follow-up

- Merge, and confirm the two-player test passes on the deployed site.
- Add phone and computer screenshots to go-game-domain#18, then close it.
