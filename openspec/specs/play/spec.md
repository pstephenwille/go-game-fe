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

### Requirement: Remove captured Stones

Captured Stones SHALL leave the Board on both Players' pages without reloading.

#### Scenario: Player captures

- **WHEN** a Player's Placement takes the last Liberty of the opponent's Stones
- **THEN** those Stones disappear

#### Scenario: Opponent captures

- **WHEN** the opponent's Placement takes the last Liberty of the Player's Stones
- **THEN** those Stones disappear

#### Scenario: Reloading

- **WHEN** a Player reloads the page after a Capture
- **THEN** the captured Stones are still gone

#### Scenario: Playing there again

- **WHEN** a Player chooses a Point whose Stone was captured, on their turn
- **THEN** their Stone is placed there

### Requirement: Explain Self-Capture

A Placement that would be a Self-Capture SHALL be refused with the reason, without being sent.

#### Scenario: Self-Capture

- **WHEN** a Player chooses a Point where their Stones would have no Liberties
- **THEN** they are told "That Placement would leave your Stones with no Liberties.", nothing is sent, and it is still their turn

### Requirement: Explain Situational Superko

A Placement that would break Situational Superko SHALL be refused with the reason, without being sent.

#### Scenario: Retaking at once

- **WHEN** a Player chooses a Point where their Stone would return the Board to an earlier state with the same Player's turn next
- **THEN** they are told "That Placement would repeat an earlier Board.", nothing is sent, and it is still their turn
