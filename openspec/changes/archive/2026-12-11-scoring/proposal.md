# Proposal

## Why

When both Players pass, the site doesn't say who won. Tracked as go-game-domain#19.

## What Changes

- A Game that ends by Passes shows the winner, a score table, and a mark on each Point that counts.

Out of scope: agreeing on dead Stones (go-game-domain#8), and captured counts (go-game-domain#22).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `play`: the result of a Game

## Impact

- The Game page and the Board. Upgrades to `go-game-engine` 0.5.0. No new dependencies.
- The two-player test plays to a winner.
