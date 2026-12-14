# your-games Specification

## Purpose

Takes a Player back to their Games from the home page.

## Requirements

### Requirement: List a Player's Games

A signed-in Player's home page SHALL list their Games, and choosing one SHALL open it.

#### Scenario: Games listed

- **WHEN** a Player opens the home page
- **THEN** each of their Games shows the opponent, the Player's own Color, whose turn it is or who won, and the date it was last played

#### Scenario: Opening a Game

- **WHEN** a Player chooses a Game
- **THEN** they see that Game

#### Scenario: Opponent without a name

- **WHEN** an opponent has no Player Name, or it cannot be read
- **THEN** that Game is listed as against "Your friend"

#### Scenario: No Games

- **WHEN** a Player without Games opens the home page
- **THEN** they are told "You have no Games yet." and can challenge a friend

#### Scenario: Games do not load

- **WHEN** the Games cannot be read
- **THEN** the Player is told to reload the page, and can still challenge a friend

#### Scenario: Returning to the tab

- **WHEN** a Player returns to the tab after the opponent has moved
- **THEN** the list shows that it is their turn

### Requirement: Order the list

The list SHALL show Games where it is the Player's turn first, then those where it is the opponent's, then finished ones. Within each, the most recently played SHALL be first.

#### Scenario: One of each

- **WHEN** a Player has a finished Game, one where it is the opponent's turn, and one where it is their own
- **THEN** their own turn is first and the finished Game is last

#### Scenario: Two of a kind

- **WHEN** a Player has two finished Games
- **THEN** the one played most recently is first

### Requirement: Invite a Player to choose a name

The home page SHALL invite a Player without a Player Name to choose one.

#### Scenario: No name

- **WHEN** a Player without a Player Name opens the home page
- **THEN** they see "Your friends see you as "Your friend"." and "Choose a name", which opens Profile

#### Scenario: Name chosen

- **WHEN** a Player with a Player Name opens the home page
- **THEN** they see no invitation

#### Scenario: Not known

- **WHEN** the Player's own name has not arrived or cannot be read
- **THEN** they see no invitation

### Requirement: List a Player's Pending Challenges

A signed-in Player's home page SHALL list, above their Games, the Pending Challenges they created, newest first, each with its link ready to copy.

#### Scenario: Pending Challenges listed

- **WHEN** a Player with two Pending Challenges opens the home page
- **THEN** each shows its Board Size, the date and time it was created and its link, the newer one first

#### Scenario: Copying a link

- **WHEN** a Player presses Copy on a Pending Challenge
- **THEN** that Challenge's link is on their clipboard

#### Scenario: No Pending Challenges

- **WHEN** a Player without Pending Challenges opens the home page
- **THEN** they are told "You have no pending Challenges." and their Games still show

#### Scenario: Pending Challenges do not load

- **WHEN** the Pending Challenges cannot be read
- **THEN** the Player is told to reload the page, and their Games still show

### Requirement: Head the Games

A signed-in Player's home page SHALL head their Games with "Games", below the Pending Challenges.

#### Scenario: Games headed

- **WHEN** a Player with Games opens the home page
- **THEN** a "Games" heading names the list of their Games

#### Scenario: No Games under their heading

- **WHEN** a Player without Games opens the home page
- **THEN** "You have no Games yet." shows under the "Games" heading, apart from the Pending Challenges

### Requirement: Cancel a Pending Challenge

Each Pending Challenge on the home page SHALL offer Cancel Challenge, which cancels it without asking to confirm.

#### Scenario: Canceling

- **WHEN** a Player presses Cancel Challenge on one of two Pending Challenges
- **THEN** that Challenge is canceled and leaves the list at once, and the other stays

#### Scenario: Last one canceled

- **WHEN** a Player cancels their only Pending Challenge
- **THEN** they are told "You have no pending Challenges."

#### Scenario: Cancel fails

- **WHEN** canceling a Pending Challenge fails
- **THEN** it stays in the list and the Player is told "That didn't work. Try again."
