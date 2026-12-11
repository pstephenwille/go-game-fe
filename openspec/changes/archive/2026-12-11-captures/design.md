# Design

## Context

The Board looks for a Stone by searching the Game's Moves. The Game page already loads the engine.

## Goals / Non-Goals

**Goals:** the Board draws what the engine reports, and knows no rules.

**Non-Goals:** animating Captures.

## Decisions

**Give the Board its Stones.** The Game page asks the engine's `stonesOnBoard` and passes the result. The Board still needs the Moves to mark the last Stone, which is always on the Board because Self-Capture is illegal.

**Refuse Self-Capture on the second tap.** The engine is asked when a Placement is about to be sent, as it is today, so touch and mouse behave alike.

## Risks / Trade-offs

- [The engine throws for a corrupt Game Record, and the page would go blank] → only old test Games can be corrupt, and Gameplay rejects the rest.
