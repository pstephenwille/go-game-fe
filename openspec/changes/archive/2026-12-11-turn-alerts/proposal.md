# Proposal

## Why

A Player whose Game is closed isn't told when it is their turn. Tracked as go-game-domain#24.

## What Changes

- Your Games invites a Player to turn on Alerts.
- Profile has a switch for this browser's Alerts.
- The browser shows an Alert with the site closed, and choosing it opens the Game.
- Signing out turns this browser's Alerts off.

Out of scope: email, iPhones, and the opponent's name in an Alert.

## Capabilities

### New Capabilities

- `alerts`: turning Alerts on and off, and showing them

### Modified Capabilities

- `accounts`: signing out turns Alerts off

## Impact

- Needs Alerts in `go-game-gameplay`, deployed first. `go-game-domain` 0.9.0. No new dependencies.
- The site gets its first service worker. It only shows Alerts, and stores no pages.
