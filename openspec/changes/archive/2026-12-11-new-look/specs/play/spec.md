# Spec Delta

## ADDED Requirements

### Requirement: Confirm a Placement made by touch

Touching an empty Point on the Player's turn SHALL preview their Stone there. Touching the same Point again SHALL place it.

#### Scenario: First touch

- **WHEN** a Player touches an empty Point on their turn
- **THEN** a faint Stone of their Color is shown there, they are told to tap again to place it, and nothing is sent

#### Scenario: Second touch on the same Point

- **WHEN** they touch that Point again
- **THEN** their Stone is placed there

#### Scenario: Second touch on another Point

- **WHEN** they touch a different empty Point instead
- **THEN** the faint Stone moves there, and nothing is sent

#### Scenario: Mouse or keyboard

- **WHEN** a Player chooses a Point with a mouse or the keyboard
- **THEN** their Stone is placed without a second step

#### Scenario: Opponent's turn

- **WHEN** a Player touches a Point on the opponent's turn
- **THEN** no faint Stone is shown

### Requirement: Preview under the mouse

On the Player's turn, an empty Point under the mouse SHALL show a faint Stone of their Color.

#### Scenario: Player's turn

- **WHEN** a Player moves the mouse over an empty Point on their turn
- **THEN** a faint Stone of their Color is shown there

#### Scenario: Opponent's turn

- **WHEN** a Player moves the mouse over an empty Point on the opponent's turn
- **THEN** no faint Stone is shown

### Requirement: Mark the last Stone

The Board SHALL mark the last Stone placed, and no other.

#### Scenario: Another Stone is placed

- **WHEN** either Player places a Stone
- **THEN** the mark moves to it

#### Scenario: New Game

- **WHEN** a Game has no Moves
- **THEN** nothing is marked

#### Scenario: Screen reader

- **WHEN** a Player reaches the last Stone with a screen reader
- **THEN** they are told that it was the last one placed

### Requirement: Show the turn in the tab title

While a Game is open, the browser tab's title SHALL say when it is the Player's turn.

#### Scenario: Player's turn

- **WHEN** it becomes the Player's turn
- **THEN** the title says "Your turn"

#### Scenario: Opponent's turn

- **WHEN** it becomes the opponent's turn
- **THEN** the title no longer says so

#### Scenario: Leaving the Game

- **WHEN** the Player leaves the Game's page on their turn
- **THEN** the title no longer says so
