# landing Specification

## Purpose

Shows everyone what the site is for, with a Board to practice on.

## Requirements

### Requirement: Welcome everyone

The landing page SHALL show visitors and signed-in Players alike what the site is for, a practice Board, and a way to challenge a friend.

#### Scenario: Visitor

- **WHEN** a signed-out visitor opens the landing page
- **THEN** they see "Play Go with a friend", how it works, an empty Board and "Challenge a friend"

#### Scenario: Signed-in Player

- **WHEN** a signed-in Player opens the landing page
- **THEN** they see the same page, with the practice Board

#### Scenario: Not yet known

- **WHEN** the site has not yet worked out whether someone is signed in
- **THEN** the landing page says it is loading

### Requirement: Practice Board

A visitor SHALL be able to make both sides' Moves on the practice Board, under the same rules as a Game.

#### Scenario: Placing Stones

- **WHEN** a visitor chooses an empty Point, and then another
- **THEN** a black Stone appears on the first and a white Stone on the second, and the page says whose turn is next

#### Scenario: Capture

- **WHEN** a visitor's Placement captures Stones
- **THEN** those Stones are removed

#### Scenario: Illegal Placement

- **WHEN** a visitor chooses a Point where a Placement would be illegal
- **THEN** no Stone appears, and they are told why

#### Scenario: Both sides pass

- **WHEN** a visitor passes for Black and then for White
- **THEN** they see which Color won and by how much, the score table and the marked Points, and no more Stones can be placed

#### Scenario: Choosing a Point after the end

- **WHEN** the practice Game has been scored and a visitor chooses a Point
- **THEN** nothing changes, and no message is shown

#### Scenario: Touch

- **WHEN** a visitor touches an empty Point
- **THEN** a Stone is previewed, and touching the same Point again places it

#### Scenario: Rules engine doesn't load

- **WHEN** the rules engine can't be loaded
- **THEN** the landing page says "The Board didn't load. Reload the page."

### Requirement: Start over

A visitor SHALL be able to clear the practice Board.

#### Scenario: Starting over

- **WHEN** a visitor chooses "Start over"
- **THEN** the Board is empty, and it is Black's turn

#### Scenario: Nothing to clear

- **WHEN** no Move has been made
- **THEN** "Start over" cannot be chosen

### Requirement: Keep the practice Board in the browser

The browser SHALL keep the practice Board until "Start over", for each Player apart and for its visitors together. The practice Board SHALL send nothing.

#### Scenario: Leaving

- **WHEN** someone makes Moves, leaves or reloads the page and returns
- **THEN** nothing was sent, and their Stones are still there

#### Scenario: Started over

- **WHEN** someone chooses "Start over", leaves the page and returns
- **THEN** the Board is empty

#### Scenario: Another Player

- **WHEN** a different Player signs in, or the Player signs out
- **THEN** the first Player's Stones do not show

#### Scenario: Visitor signs in

- **WHEN** a visitor makes Moves and signs in as a Player with no practice Board kept
- **THEN** the Player has the visitor's Stones, and visitors have an empty Board

#### Scenario: Visitor signs in to a Board of their own

- **WHEN** a visitor makes Moves and signs in as a Player with a practice Board kept
- **THEN** the Player sees their own Stones

#### Scenario: Cannot be read

- **WHEN** the practice Board the browser kept cannot be read
- **THEN** the Board is empty
