# Proposal

## Why

A Game can be reached only by its link, so closing the tab loses it. Tracked as go-game-domain#20.

## What Changes

- The home page lists the signed-in Player's Games: who each is against, the Player's Color, and whose turn it is or who won, and the date it was last played.
- In the menu, a Player's "Home" becomes "Your Games".
- The home page invites a Player without a Player Name to choose one.

Out of scope: listing Challenges that no one has accepted, and updating the list while it is open.

## Capabilities

### New Capabilities

- `your-games`: a Player's home page

### Modified Capabilities

- `navigation`: Your Games in the menu

## Impact

- Needs `GET /games` from `go-game-gameplay`, deployed first. `go-game-domain` 0.8.0. No new dependencies.
- The two-player test returns to its Game from the list.
