# Proposal

## Why

The site still looks like a skeleton, and more screens are coming. Settling one look first means later changes build on it instead of being restyled. Tracked as go-game-domain#15.

## What Changes

- Every screen (sign-in, home, Challenge and Game) shares a calm, warm look and works at phone and computer sizes.
- A nav menu offers Home and Sign out. On a phone it opens from a Menu button. Later changes add their own links.
- The Board is wooden, with shaded Stones.
- Placing a Stone by touch takes two taps on the same Point. A mouse previews the Stone on hover and places it with one click.
- The last Stone placed is marked.
- The browser tab title says when it is the Player's turn.

Out of scope: a dark theme, player names, captured-Stone counts (go-game-domain#22), sounds (#23) and alerts (#24).

## Capabilities

### New Capabilities

- `navigation`: the menu that takes a Player around the site, on any size of screen

### Modified Capabilities

- `play`: placing by touch, previewing a Placement, marking the last Stone, and showing the turn in the tab title

## Impact

- go-game-fe only: the layout, the Board, the Game page, the sign-in theme and the shared styles. No contract, service or dependency changes.
- The two-player test still clicks with a mouse. It reaches Sign out through the menu, which stays in view at its computer-sized window.
