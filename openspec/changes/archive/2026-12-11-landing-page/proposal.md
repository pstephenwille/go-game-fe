# Proposal

## Why

A visitor sees only a sign-in form, so they must create an account before learning what the site does. Tracked as go-game-domain#30.

## What Changes

- A signed-out visitor's home page says what the site is for, and has a Board they can place Stones on for both sides.
- "Challenge a friend" works for visitors: they sign in, and the Challenge is created.
- The sign-in form appears only where an account is needed, below the nav menu.

Out of scope: an opponent run by the computer, saving what a visitor did on the Board, and larger Boards.

## Capabilities

### New Capabilities

- `landing`: the home page a visitor sees

### Modified Capabilities

- `accounts`: which pages need signing in, and what signing out shows
- `navigation`: the menu for visitors
- `challenges`: challenging a friend before signing in

## Impact

- The site only. No contract or backend changes, and no new dependencies.
- The two-player test starts from the landing page.
