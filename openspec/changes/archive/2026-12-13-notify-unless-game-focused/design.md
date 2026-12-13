# Design

## Context

The worker reads `visibilityState` from each window client to decide whether the Player is looking at the Game.

## Decisions

- **Use `WindowClient.focused`.** Only one window has focus at a time, and it leaves the browser when the Player switches to another app or monitor, so it is the closest signal to where the Player's attention is. Someone watching the Game without clicking into it gets a Notification they did not need; a needless Notification is a smaller cost than a missed turn.
