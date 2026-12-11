# alerts Specification

## Purpose

Tells a Player about their Games through their browser, even with the site closed.

## Requirements

### Requirement: Invite a Player to turn on Alerts

Your Games SHALL invite a Player to turn on Alerts in a browser that can show them.

#### Scenario: Turned on

- **WHEN** a Player chooses "Turn on alerts" and allows them
- **THEN** Alerts are on in this browser, and the invitation is gone

#### Scenario: Dismissed

- **WHEN** a Player dismisses the invitation
- **THEN** it does not return in this browser

#### Scenario: Not allowed

- **WHEN** a Player chooses "Turn on alerts" and the browser blocks them
- **THEN** they are told to allow alerts in the browser's settings

#### Scenario: Question left unanswered

- **WHEN** a Player chooses "Turn on alerts" and closes the browser's question without answering
- **THEN** Alerts stay off, and the invitation stays

#### Scenario: Browser cannot show Alerts

- **WHEN** the browser cannot show Alerts, or already blocks them
- **THEN** there is no invitation

#### Scenario: Not turned on

- **WHEN** turning Alerts on fails for any other reason
- **THEN** the Player is told to try again

### Requirement: Switch Alerts on Profile

Profile SHALL have a switch for this browser's Alerts.

#### Scenario: Switched off

- **WHEN** a Player switches Alerts off
- **THEN** this browser shows no more

#### Scenario: Switched on

- **WHEN** a Player switches Alerts on and allows them
- **THEN** Alerts are on in this browser

#### Scenario: Browser cannot show Alerts

- **WHEN** the browser cannot show Alerts
- **THEN** Profile says so in place of the switch

### Requirement: Show Alerts

The browser SHALL show a Player's Alerts whether or not the site is open.

#### Scenario: Their turn

- **WHEN** an Alert arrives that it is the Player's turn
- **THEN** the browser shows "It's your turn"

#### Scenario: Game ended

- **WHEN** an Alert arrives that a Game has ended
- **THEN** the browser shows "Your Game has ended"

#### Scenario: Chosen

- **WHEN** a Player chooses an Alert
- **THEN** they see that Game

#### Scenario: Two Alerts from one Game

- **WHEN** a second Alert arrives from the same Game
- **THEN** it replaces the first

#### Scenario: Game in view

- **WHEN** an Alert arrives while the Player has that Game in view
- **THEN** the browser shows nothing
