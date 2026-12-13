## MODIFIED Requirements

### Requirement: Show Notifications

The browser SHALL show a Player's Notifications whether or not the site is open.

#### Scenario: Their turn

- **WHEN** a Notification arrives that it is the Player's turn
- **THEN** the browser shows "It's your turn"

#### Scenario: Game ended

- **WHEN** a Notification arrives that a Game has ended
- **THEN** the browser shows "Your Game has ended"

#### Scenario: Chosen

- **WHEN** a Player chooses a Notification
- **THEN** they see that Game

#### Scenario: Two Notifications from one Game

- **WHEN** a second Notification arrives from the same Game
- **THEN** it replaces the first

#### Scenario: Game in view

- **WHEN** a Notification arrives while a tab showing that Game has focus
- **THEN** the browser shows nothing

#### Scenario: Game open without focus

- **WHEN** a Notification arrives while that Game is visible but another window or app has focus
- **THEN** the browser shows it
