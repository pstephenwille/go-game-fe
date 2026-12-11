# Spec Delta

## ADDED Requirements

### Requirement: Show who won

A Game that ended by Passes SHALL show each Player who won and by how much.

#### Scenario: Winner

- **WHEN** a Game ends by Passes and the Player's score is 2.5 higher
- **THEN** they are told "You won by 2.5 points."

#### Scenario: Loser

- **WHEN** a Game ends by Passes and the opponent's score is 2.5 higher
- **THEN** the Player is told "Your opponent won by 2.5 points."

#### Scenario: Reloading

- **WHEN** a Player opens a Game that has already ended by Passes
- **THEN** they see the result

### Requirement: Show how the score was reached

A Game that ended by Passes SHALL show each Player's Stones, surrounded Points, Komi and total, and mark each surrounded Point with the Color it counts toward.

#### Scenario: Score table

- **WHEN** a Game ends by Passes
- **THEN** both Players see the same table

#### Scenario: Marked Points

- **WHEN** a Game ends by Passes
- **THEN** each surrounded Point has a small square in its Color, and other empty Points have none

#### Scenario: Screen reader

- **WHEN** a Player reaches a marked Point with a screen reader
- **THEN** they are told which Color it counts toward

#### Scenario: Resignation

- **WHEN** a Game ends by Resignation
- **THEN** the winner is named, with no score and no marked Points

#### Scenario: Game in progress

- **WHEN** a Game has not ended
- **THEN** no score is shown

## MODIFIED Requirements

### Requirement: Show that a Game has ended

Once a Game has ended, the page SHALL say so, and SHALL let neither Player make a Move.

#### Scenario: Both Players passed

- **WHEN** Black passes and then White passes
- **THEN** both are told who won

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
