# Proposal

## Why

A Notification was hidden while a tab showing its Game had focus. In Vivaldi with two profiles, a window of the other profile having focus still hid it, so the browser's focus signal cannot be trusted to hide one (go-game-domain #76).

## What Changes

- Every Notification is shown, whatever tab, window or app has focus.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `notifications`: a Notification is shown even while its Game is in view.

## Impact

`public/notifications-worker.js` and its test. No contract change.
