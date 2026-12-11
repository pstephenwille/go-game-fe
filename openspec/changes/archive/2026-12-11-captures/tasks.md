# Tasks

Each behavior is built test first.

## 1. Captures

- [x] 1.1 Upgrade the engine and domain packages; the existing tests pass
- [x] 1.2 Draw the Stones the engine reports; tests cover either Player capturing, opening a Game after a Capture, and playing there again

## 2. Self-Capture

- [x] 2.1 Explain why it is refused; a test covers the message and that nothing is sent

## 3. Integration

- [x] 3.1 Play a Capture in the two-player test; it passes against a local build
- [x] 3.2 Run `pnpm check` and `pnpm test`; both pass

## Workflow follow-up

- Merge, and confirm the two-player test passes on the deployed site.
- Add phone and computer screenshots to go-game-domain#16, then close it.
