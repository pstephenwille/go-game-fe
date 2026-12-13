# Proposal

## Why

A Notification is hidden while the Player has its Game in view, and the worker treats a visible tab as in view. On Linux a window counts as visible unless it is minimized, even when other windows cover it, and a Game on another monitor counts as visible while the Player works elsewhere. Two Players in two Vivaldi profiles got no Notifications at all (go-game-domain #75).

## What Changes

- A Notification is hidden only while a tab showing its Game has focus.
- It is shown when the Game is open but another window or app has focus, when the Game is in a hidden tab, and when another page is open.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `notifications`: "Game in view" means a tab showing the Game has focus, not merely that it is visible.

## Impact

`public/notifications-worker.js` and its test. No contract change.
