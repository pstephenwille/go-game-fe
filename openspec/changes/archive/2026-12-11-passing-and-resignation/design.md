# Design

## Context

The Game page assumes that every Move is a Placement. `GameFollower` merges the Moves it reads with those announced.

## Goals / Non-Goals

**Goals:** a Move of any kind arrives the same way.

**Non-Goals:** showing the score.

## Decisions

**Work out every message from the last Move and the engine's `gameEnd`.** Reloading the page then shows the same message.

**Disable the buttons on the opponent's turn instead of hiding them.** The page doesn't jump each turn.

**Confirm with HeroUI's `AlertDialog`.** It handles focus and the Escape key, and is already installed.

**Keep the last-Stone mark through a Pass.** It marks the last Stone placed, whatever came after.

## Risks / Trade-offs

- [A Pass tapped by accident cannot be undone] → accepted when it was decided that Pass asks nothing.
