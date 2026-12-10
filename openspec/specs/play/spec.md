# play Specification

## Purpose

Shows a Game to its two Players and lets them place Stones. Gameplay decides whether a Placement is accepted.

## Requirements

### Requirement: Show a Game

A Game's page SHALL show its Board, every Stone on it, the Player's own Color and whose turn it is.

#### Scenario: New Game

- **WHEN** Black opens a Game with no Moves
- **THEN** they see an empty 9×9 Board with its Star Points, that they play Black, and that it is their turn

#### Scenario: Game in progress

- **WHEN** a Player opens a Game with Moves
- **THEN** every Stone is shown on its Point, in its Color

#### Scenario: Game not ready yet

- **WHEN** a Player opens a Game that has only just started and does not exist yet
- **THEN** it appears once it does

#### Scenario: Not their Game

- **WHEN** anyone else opens the Game, or no such Game exists
- **THEN** they are told so, and no Board is shown

### Requirement: Place a Stone

A Player SHALL be able to place a Stone on an empty Point on their turn. The page SHALL check the Placement with the rules engine before sending it.

#### Scenario: Legal Placement

- **WHEN** a Player chooses an empty Point on their turn
- **THEN** their Stone is shown there, and it is the opponent's turn

#### Scenario: Point already occupied

- **WHEN** a Player chooses an occupied Point on their turn
- **THEN** they are told why they can't, and nothing is sent

#### Scenario: Opponent's turn

- **WHEN** a Player chooses a Point on the opponent's turn
- **THEN** nothing is sent

#### Scenario: Placement rejected

- **WHEN** Gameplay rejects a Placement
- **THEN** the page tells the Player and shows the Game as Gameplay has it

#### Scenario: Keyboard

- **WHEN** a Player moves to a Point and chooses it with the keyboard alone
- **THEN** their Stone is placed there

### Requirement: Show Stones live

The opponent's Stones SHALL appear without reloading the page, each exactly once and in order.

#### Scenario: Opponent places a Stone

- **WHEN** the opponent places a Stone
- **THEN** it appears on the Board, and it is the Player's turn

#### Scenario: Same Stone announced twice

- **WHEN** a Stone that is already shown is announced again
- **THEN** the Board does not change

#### Scenario: Connection lost

- **WHEN** the connection drops and the opponent places a Stone before it is back
- **THEN** the Player is told that the page is reconnecting, and the Stone appears once it has
