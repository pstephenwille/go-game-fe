# Design

## Context

The Game page asks the engine how a Game ended. The Board draws Stones and marks the last one.

## Goals / Non-Goals

**Goals:** a score that Players can check against the Board.

**Non-Goals:** showing the score during play.

## Decisions

**Replace the "Both Players passed" message with the winner.** The table explains the rest.

**Put the table where the buttons were.** It is beside the Board on a computer, and below it on a phone.

**Mark Points with squares.** They cannot be mistaken for Stones, Star Points or the last-Stone mark.

## Risks / Trade-offs

- [Five columns are tight on a phone] → short headings, and the screenshots check it.
