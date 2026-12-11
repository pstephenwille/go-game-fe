# Proposal

## Why

The Board draws a Stone for every Placement, so captured Stones never leave it. Tracked as go-game-domain#16.

## What Changes

- The Board shows the Stones the rules engine says are on it. Captured Stones disappear at once for both Players.
- A Placement that would be a Self-Capture is refused with the reason.

Out of scope: animating Captures, and counting captured Stones (go-game-domain#22).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `play`: captured Stones leave the Board, and Self-Capture is explained

## Impact

- The Game page and the Board. Upgrades to `go-game-engine` 0.2.0.
- The two-player test plays a Capture.
