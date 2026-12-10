# Design

## Context

Each Point is a button holding its own SVG, so clicks, focus and screen-reader names already work. HeroUI supplies buttons and menus; sign-in is Amplify's Authenticator, which has its own theme variables. The mockup is at https://claude.ai/artifact/8MdSDRB2GKDMXh3hdGHRVj.

## Goals / Non-Goals

**Goals:** one set of color variables that every screen uses; no new dependency.

**Non-Goals:** a dark theme. Replacing Amplify's sign-in form.

## Decisions

**Decide touch or mouse per press, not per device.** The Board notes the press's `pointerType` and asks for a second tap only after `touch`; keyboard presses have none. Detecting phones by screen size or user agent was rejected: a touchscreen laptop has both, and a small window is not a finger.

**Keep the previewed Point in the Board.** It is display state that Gameplay never sees. It clears whenever the Game's Moves change. Hover preview is CSS alone, limited to `@media (hover: hover)` because touch browsers leave a tapped element hovered.

**Draw wood and Stones with CSS and SVG gradients.** They are sharp at any size and need no image files. The gradients are defined once for the Board, since 81 Points would repeat them.

**Name the last Stone in its label.** "…black stone, last placed" reaches screen readers, where a visual mark would not. Tests that look for labels ending in "stone" change with it.

**Set the colors through HeroUI's and Amplify's own variables.** One set of values in `styles.css` feeds both, so sign-in matches without rebuilding it.

**Set the tab title through `document.title`.** React's `<title>` element would come after the one in `index.html`, and browsers show the first.

**Show the menu inline from Tailwind's `sm` width up, and HeroUI's Dropdown below it.** Dropdown handles Escape and focus. Only one of the two is rendered to screen readers at a time.

## Risks / Trade-offs

- [Two taps could annoy Players] → a press costs one extra tap only on touch; the hint explains it.
- [Amplify's styles may win over the variables] → check sign-in by screenshot at both sizes.
- [The two-player test finds Sign out by role] → keep the name and its button role on wide screens.
