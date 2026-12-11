# Design

## Context

A browser shows an Alert with the site closed only through a service worker: a script that it keeps and runs when a message arrives.

## Decisions

**Ask for permission only after the Player chooses a button.** Browsers may block a site that asks unprompted, and only the Player can undo that.

**Remember a dismissed invitation in the browser.** Alerts belong to a browser, so the choice does too.

**Take the switch's position from the browser itself.** It knows whether Alerts are on, so nothing can disagree with it.

**When Your Games opens with Alerts on, save the browser's address again.** This repairs an address Gameplay has lost, and gives a shared browser's Alerts to whoever is signed in.

**When signing out, cancel the address in the browser and then tell Gameplay.** The first alone stops Alerts, so being offline can't leave them on.

**Show nothing while the Player has that Game in view.** They already see the Move.

## Risks / Trade-offs

- [The computer's own Do Not Disturb can hide Alerts] → out of the site's control.
- [Alerts need the browser running on a computer] → accepted; push services hold an Alert until it is.
