# Tasks

Each behavior is built test first, one at a time.

## 1. Look

- [x] 1.1 Set the color and font variables for HeroUI, Amplify and the Board in `styles.css`; `pnpm check` passes
- [x] 1.2 Restyle the home and Challenge pages; a test at 360 pixels wide shows neither scrolls sideways
- [x] 1.3 Theme sign-in; the sign-in tests pass, and it matches the other screens in screenshots at both sizes

## 2. Nav menu

- [x] 2.1 Show Home and Sign out in view on a wide screen; tests cover both
- [x] 2.2 Put them behind a Menu button on a narrow screen; tests cover opening it, choosing, and Escape

## 3. Game screen

- [x] 3.1 Draw the wooden Board and shaded Stones, laid out as in the mockup; the play tests pass, and a test at 360 pixels wide shows no sideways scroll
- [x] 3.2 Mark the last Stone and name it in its label; tests cover a new Game and the mark moving
- [x] 3.3 Show the turn in the tab title; tests cover each turn and leaving the Game

## 4. Placing a Stone

- [x] 4.1 Preview on the first touch and place on the second; tests cover the same Point, another Point and the opponent's turn
- [x] 4.2 Keep mouse and keyboard to one step; the existing tests for both pass
- [x] 4.3 Preview under the mouse on the Player's turn only; tests cover both turns

## 5. Integration

- [x] 5.1 Run `pnpm check`, `pnpm test`, and the two-player test against a local build; all pass
- [x] 5.2 Take phone and computer screenshots of every screen

## Workflow follow-up

- Merge, and confirm the two-player test passes on the deployed site.
- Add the screenshots to go-game-domain#15, then close it.
- Archive the change.
