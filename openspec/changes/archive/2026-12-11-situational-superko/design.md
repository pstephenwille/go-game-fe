# Design

## Context

The Game page asks the engine about each Placement before sending it, and has a message for each problem code.

## Goals / Non-Goals

**Goals:** only a new message.

**Non-Goals:** marking the forbidden Point on the Board.

## Decisions

**Refuse on the second tap,** like the other illegal Placements.

## Risks / Trade-offs

- [A Player new to Go may not know why repeating is forbidden] → the message says what is wrong; explaining the rules is out of scope.
