# Spec Delta

## ADDED Requirements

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
