# Design

## Context

Gameplay gives out Game Records. The engine and `describe-game.ts` already turn one into a message such as "It's your turn."

## Decisions

**Reuse a Game page's messages.** The list and the page cannot disagree.

**Put Games in three groups: the Player's turn, the opponent's turn, finished.** Within a group, the most recently played is first.

**Read the list when the page opens and when the Player returns to its tab.** It shares no connection with a Game, so it doesn't change while the Player watches.

**Show dates in the Player's own language and time zone.** The browser formats them.

## Risks / Trade-offs

- [One request for each different opponent's name] → accepted; friends are few.
