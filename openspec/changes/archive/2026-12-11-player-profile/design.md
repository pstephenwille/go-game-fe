# Design

## Context

A Game Record holds each Player's id. The Player's identity token holds their email.

## Decisions

**Read the email from the identity token.** No service sends it, so none can send it to the wrong Player.

**Show the Game without waiting for the name.** The opponent is "your friend" until it arrives, and stays so if it can't be read. A Game must work while Players is down (ADR 0005).

**Read the name when the Game page opens.** A name changed during a Game appears on the next visit.

## Risks / Trade-offs

- ["Your friend" may show briefly before the name] → accepted; waiting would delay the Board.
- [Players who never open Profile stay "your friend"] → accepted; Your Games (go-game-domain#20) may make a name worth asking for.
