# Proposal

## Why

Players need to pass and resign so that a Game can end. Tracked as go-game-domain#18.

## What Changes

- First, tests that a double-click sends one Placement and that an outdated read removes no Stones (go-game-domain#28, numbers 2 and 4).
- Pass and Resign buttons beside the Board, or below it on a phone, with a reminder to capture dead Stones first.
- The Player is told when either Player passes or resigns, and when the Game has ended.

Out of scope: who won by Passes (go-game-domain#19), and the rest of go-game-domain#28.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `play`: passing, resigning and Game End

## Impact

- The Game page, and how it follows a Game. Upgrades to `go-game-engine` 0.4.0 and `go-game-domain` 0.6.0. No new dependencies.
- The two-player test plays to a Game End.
