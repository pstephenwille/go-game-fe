# Proposal

## Why

A Player has only a sign-in email, so opponents cannot recognize each other. Tracked as go-game-domain#21.

## What Changes

- A Profile page, opened from the nav menu, where a Player sees their own email and chooses their Player Name.
- A Game shows the opponent's Player Name wherever it says "your opponent" now. An opponent without one is "your friend".

Out of scope: asking a Player to choose a name before they play, and showing names on the Challenge page.

## Capabilities

### New Capabilities

- `profile`: a Player's own email and Player Name

### Modified Capabilities

- `play`: shows who the opponent is
- `navigation`: Profile in the menu

## Impact

- Needs the `player-names` requests from `go-game-players`, deployed first. No new dependencies.
- The two-player test chooses a Player Name, and its opponent sees it.
