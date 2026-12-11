# Spec Delta

## ADDED Requirements

### Requirement: Show who the opponent is

A Game's page SHALL call the opponent by their Player Name, or "your friend" if they have none, wherever it mentions them.

#### Scenario: Beside the Board

- **WHEN** a Player who plays Black opens a Game against Ada.Lovelace
- **THEN** they see "You play Black against Ada.Lovelace."

#### Scenario: Messages

- **WHEN** it is Ada.Lovelace's turn, or Ada.Lovelace passes, resigns or wins
- **THEN** the messages say "Ada.Lovelace" instead of "your opponent", as in "It's Ada.Lovelace's turn."

#### Scenario: Opponent without a name

- **WHEN** the opponent has no Player Name
- **THEN** the page says "You play Black against your friend." and "Your friend passed. It's your turn."

#### Scenario: Name not available

- **WHEN** the name has not arrived or cannot be read
- **THEN** the opponent is "your friend", and the Game can be played
