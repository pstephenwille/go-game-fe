# Design

## Context

The sign-in form wraps the whole site: nothing, including the nav menu, is drawn until someone signs in. The Board, the rules engine and the score table already run in the browser, and the Board knows nothing about Gameplay.

## Goals / Non-Goals

**Goals:** something to try within seconds; the same Board and rules as a Game.

**Non-Goals:** teaching the rules; a visitor's Moves becoming a Game.

## Decisions

**Move the sign-in form inside the pages.** The pages are always drawn. Each page that needs an account is wrapped in the sign-in form, and the home page chooses between its two versions. Links keep working because the address never changes while someone signs in.

**Show the form below the nav menu.** Today it covers the whole screen, which would leave visitors no way back.

**Give "Challenge a friend" its own address, `/challenges/new`.** It needs an account like any other page, then creates one Challenge and replaces itself with that Challenge's page. Nothing has to be remembered across signing in, and Back doesn't create a second Challenge. "Sign in" likewise gets `/sign-in`, which goes home.

**Keep the practice Board's Moves in the page.** The page gives them to the engine as it would a Game Record. It is not a Game, so nothing is stored.

**Name Colors, not Players.** The visitor plays both sides, so "Black's turn" and "Black won by 1.5 points" replace "Your turn" and "You won".

**Leave out Resign.** "Start over" does what a visitor would want from it.

## Risks / Trade-offs

- [Anyone signed in who opens `/challenges/new` creates a Challenge] → an unaccepted Challenge affects no one.
- [A signed-in Player could glimpse the landing page while loading] → neither home page shows until the site knows.
- [The change moves how every page gets its services] → that comes first, with the existing tests passing, before anything new is built.
