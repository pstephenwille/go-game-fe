# Tasks

Each behavior is built test first.

## 1. Sign in only where needed (go-game-domain#31, its own pull request)

- [x] 1.1 Draw the pages for everyone, with the sign-in form inside those that need it; tests cover a Challenge link, loading and signing out
- [x] 1.2 Offer visitors Sign in from the menu; tests cover both menus and leaving the form

## 2. Landing page (go-game-domain#30)

- [x] 2.1 Show visitors the headline and an empty Board; tests cover a visitor and a signed-in Player
- [x] 2.2 Place both sides' Stones; tests cover turns, a Capture, an illegal Placement and touch
- [x] 2.3 Pass and show the result; tests cover the winner, the table and no further Stones
- [x] 2.4 Start over; tests cover an empty and a used Board
- [x] 2.5 Challenge a friend before signing in; tests cover one Challenge created, and going back

## 3. Integration

- [x] 3.1 Start the two-player test from the landing page; it passes against a local build
- [x] 3.2 Run `pnpm check` and `pnpm test`; both pass

## Workflow follow-up

- Merge, and confirm the two-player test passes on the deployed site.
- Add phone and computer screenshots to go-game-domain#30, then close it.
