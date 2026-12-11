# Spec Delta

## ADDED Requirements

### Requirement: Send each Move once

While a Move is being sent, the page SHALL send no other.

#### Scenario: Double-click

- **WHEN** a Player double-clicks an empty Point
- **THEN** one Placement is sent

### Requirement: Never go back to an older Game

The page SHALL NOT remove a Move it already shows.

#### Scenario: Outdated read

- **WHEN** a Stone is announced while the Game is being read, and the read's reply lacks it
- **THEN** the Stone stays on the Board

#### Scenario: Stone placed while the page opens

- **WHEN** the page opens a Game
- **THEN** it connects before it reads, so that no Move falls between the two

### Requirement: Pass

A Player SHALL be able to pass on their turn, without confirming.

#### Scenario: Player passes

- **WHEN** a Player chooses Pass on their turn
- **THEN** the Board does not change, and they are told "You passed. It's your opponent's turn."

#### Scenario: Opponent passes

- **WHEN** the opponent passes
- **THEN** the Player is told "Your opponent passed. It's your turn."

#### Scenario: Opponent's turn

- **WHEN** it is the opponent's turn
- **THEN** Pass and Resign cannot be chosen

#### Scenario: Pass rejected

- **WHEN** Gameplay rejects a Pass
- **THEN** the page tells the Player and shows the Game as Gameplay has it

### Requirement: Remind Players to capture dead Stones

While a Game goes on, the page SHALL show next to Pass: "Before you pass, capture any Stones that can't survive. Every Stone left on the Board counts."

#### Scenario: Game in progress

- **WHEN** a Player opens a Game that has not ended
- **THEN** they see the reminder

### Requirement: Resign

A Player SHALL be able to resign on their turn, after confirming.

#### Scenario: Asked to confirm

- **WHEN** a Player chooses Resign on their turn
- **THEN** they are asked "Are you sure?", and nothing is sent

#### Scenario: Confirmed

- **WHEN** they confirm
- **THEN** they are told "You resigned. Your opponent won."

#### Scenario: Changed their mind

- **WHEN** they cancel instead
- **THEN** nothing is sent, and it is still their turn

#### Scenario: Opponent resigns

- **WHEN** the opponent resigns
- **THEN** the Player is told "Your opponent resigned. You won!"

#### Scenario: Resignation rejected

- **WHEN** Gameplay rejects a Resignation
- **THEN** the page tells the Player and shows the Game as Gameplay has it

### Requirement: Show that a Game has ended

Once a Game has ended, the page SHALL say so, and SHALL let neither Player make a Move.

#### Scenario: Both Players passed

- **WHEN** Black passes and then White passes
- **THEN** both are told "Both Players passed. The Game has ended."

#### Scenario: Black passes last

- **WHEN** White passes and then Black passes
- **THEN** the Game continues, and it is White's turn

#### Scenario: No more Moves

- **WHEN** a Game has ended
- **THEN** choosing a Point sends nothing, no Stone is previewed, and the buttons and the reminder are gone

#### Scenario: Reloading

- **WHEN** a Player opens a Game that has already ended
- **THEN** they see how it ended

#### Scenario: Tab title

- **WHEN** a Game has ended
- **THEN** the tab's title does not say "Your turn"
