# notifications Specification

## Purpose

Tells a Player about their Games through their browser, even with the site closed.

## Requirements

### Requirement: Invite a Player to turn on Notifications

Your Games SHALL invite a Player to turn on Notifications in a browser that can show them.

#### Scenario: Turned on

- **WHEN** a Player chooses "Turn on notifications" and allows them
- **THEN** Notifications are on in this browser, and the invitation is gone

#### Scenario: Dismissed

- **WHEN** a Player dismisses the invitation
- **THEN** it does not return in this browser

#### Scenario: Not allowed

- **WHEN** a Player chooses "Turn on notifications" and the browser blocks them
- **THEN** they are told to allow notifications in the browser's settings

#### Scenario: Question left unanswered

- **WHEN** a Player chooses "Turn on notifications" and closes the browser's question without answering
- **THEN** Notifications stay off, and the invitation stays

#### Scenario: Browser cannot show Notifications

- **WHEN** the browser cannot show Notifications, or already blocks them
- **THEN** there is no invitation

#### Scenario: Not turned on

- **WHEN** turning Notifications on fails for any other reason
- **THEN** the Player is told to try again

### Requirement: Switch Notifications on Profile

Profile SHALL have a switch for this browser's Notifications.

#### Scenario: Switched off

- **WHEN** a Player switches Notifications off
- **THEN** this browser shows no more

#### Scenario: Switched on

- **WHEN** a Player switches Notifications on and allows them
- **THEN** Notifications are on in this browser

#### Scenario: Browser cannot show Notifications

- **WHEN** the browser cannot show Notifications
- **THEN** Profile says so in place of the switch

#### Scenario: Still loading or changing

- **WHEN** the browser hasn't said yet whether Notifications are on, or they are being switched on or off
- **THEN** the switch cannot be used

### Requirement: Keep a Player's choice between sign-ins

A Player who signs out with Notifications on SHALL have them on again when they next sign in in that browser.

#### Scenario: Signing back in

- **WHEN** a Player who signed out with Notifications on signs in again, on any page
- **THEN** Notifications are on in this browser, without the browser asking again

#### Scenario: Different Player

- **WHEN** a different Player signs in after them
- **THEN** Notifications stay off for the different Player

#### Scenario: Switched off

- **WHEN** a Player switches Notifications off, signs out and signs in again
- **THEN** Notifications stay off

#### Scenario: No longer allowed

- **WHEN** the browser no longer allows Notifications when the Player signs in again
- **THEN** they stay off, and the switch on Profile is off

#### Scenario: Not turned back on

- **WHEN** turning Notifications back on fails
- **THEN** they stay off, and the site tries again on the Player's next visit

### Requirement: Show Notifications

The browser SHALL show a Player's Notifications whether or not the site is open.

#### Scenario: Their turn

- **WHEN** a Notification arrives that it is the Player's turn
- **THEN** the browser shows "It's your turn against" and the Opponent's Player Name, or "It's your turn" if the name isn't known

#### Scenario: Game ended

- **WHEN** a Notification arrives that a Game has ended
- **THEN** the browser shows "Your Game against", the Opponent's Player Name and "has ended", or "Your Game has ended" if the name isn't known

#### Scenario: Rematch offered

- **WHEN** a Notification arrives that the Opponent offered a Rematch
- **THEN** the browser shows their Player Name and "offers you a Rematch"

#### Scenario: Rematch accepted

- **WHEN** a Notification arrives that the Opponent accepted a Rematch
- **THEN** the browser shows their Player Name and "accepted your Rematch"

#### Scenario: Rematch declined

- **WHEN** a Notification arrives that the Opponent declined a Rematch
- **THEN** the browser shows their Player Name and "declined your Rematch"

#### Scenario: Rematch with an Opponent whose name isn't known

- **WHEN** a Notification about a Rematch arrives without the Opponent's Player Name
- **THEN** the browser calls them "Your friend"

#### Scenario: Chosen

- **WHEN** a Player chooses a Notification
- **THEN** they see that Game

#### Scenario: Notification about a Rematch chosen

- **WHEN** a Player chooses a Notification about a Rematch
- **THEN** they see the new Game if it was accepted, and otherwise the ended Game

#### Scenario: Two Notifications from one Game

- **WHEN** a second Notification arrives from the same Game
- **THEN** it replaces the first

#### Scenario: Rematch after a Game ended

- **WHEN** a Notification about a Rematch arrives after one from the ended Game
- **THEN** it replaces that one, and never one from the new Game

#### Scenario: Game in view

- **WHEN** a Notification arrives while the Player has that Game in view
- **THEN** the browser shows it

#### Scenario: Game open without focus

- **WHEN** a Notification arrives while that Game is visible but another window or app has focus
- **THEN** the browser shows it
