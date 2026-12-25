# your-games Specification

## Purpose

Takes a Player back to their Games from a page of their own.

## Requirements

### Requirement: List a Player's Games

Your Games SHALL list a signed-in Player's Games, and choosing one SHALL open it.

#### Scenario: Games listed

- **WHEN** a Player opens Your Games
- **THEN** each of their Games shows the opponent, the Player's own Color, whose turn it is or who won, and the date it was last played

#### Scenario: Opening a Game

- **WHEN** a Player chooses a Game
- **THEN** they see that Game

#### Scenario: Opponent without a name

- **WHEN** an opponent has no Player Name, or it cannot be read
- **THEN** that Game is listed as against "Your friend"

#### Scenario: No Games

- **WHEN** a Player without Games opens Your Games
- **THEN** they are told "You have no Games in progress." and "None of your Games has ended yet.", and can challenge a friend

#### Scenario: Games do not load

- **WHEN** the Games cannot be read
- **THEN** the Player is told to reload the page, and can still challenge a friend

#### Scenario: Returning to the tab

- **WHEN** a Player returns to the tab after the opponent has moved
- **THEN** the list shows that it is their turn

### Requirement: Split the Games into two lists

Your Games SHALL list the Games still being played under "Games in progress" and those that have ended under "Game History", in that order, below the Pending Challenges.

#### Scenario: One of each

- **WHEN** a Player with one Game in progress and one that has ended opens Your Games
- **THEN** each Game is listed only under its own heading

#### Scenario: Nothing in progress

- **WHEN** all of a Player's Games have ended
- **THEN** "You have no Games in progress." shows under "Games in progress"

#### Scenario: Nothing ended

- **WHEN** none of a Player's Games has ended
- **THEN** "None of your Games has ended yet." shows under "Game History"

### Requirement: Order the lists

Games in progress SHALL show Games where it is the Player's turn first, then those where it is the opponent's. Within each, and in Game History, the most recently played SHALL be first.

#### Scenario: Both Players' turns

- **WHEN** a Player has a Game where it is the opponent's turn and one where it is their own
- **THEN** their own turn is first

#### Scenario: Two ended Games

- **WHEN** a Player has two Games that have ended
- **THEN** the one played most recently is first

### Requirement: Invite a Player to choose a name

Your Games SHALL invite a Player without a Player Name to choose one.

#### Scenario: No name

- **WHEN** a Player without a Player Name opens Your Games
- **THEN** they see "Your friends see you as "Your friend"." and "Choose a name", which opens Profile

#### Scenario: Name chosen

- **WHEN** a Player with a Player Name opens Your Games
- **THEN** they see no invitation

#### Scenario: Not known

- **WHEN** the Player's own name has not arrived or cannot be read
- **THEN** they see no invitation

### Requirement: List a Player's Pending Challenges

Your Games SHALL list, above the Player's Games, the Pending Challenges they created, newest first, each with its link ready to copy.

#### Scenario: Pending Challenges listed

- **WHEN** a Player with two Pending Challenges opens Your Games
- **THEN** each shows its Board Size, the date and time it was created and its link, the newer one first

#### Scenario: Copying a link

- **WHEN** a Player presses Copy on a Pending Challenge
- **THEN** that Challenge's link is on their clipboard

#### Scenario: No Pending Challenges

- **WHEN** a Player without Pending Challenges opens Your Games
- **THEN** they are told "You have no pending Challenges." and their Games still show

#### Scenario: Pending Challenges do not load

- **WHEN** the Pending Challenges cannot be read
- **THEN** the Player is told to reload the page, and their Games still show

### Requirement: Cancel a Pending Challenge

Each Pending Challenge on Your Games SHALL offer Cancel Challenge, which cancels it without asking to confirm.

#### Scenario: Canceling

- **WHEN** a Player presses Cancel Challenge on one of two Pending Challenges
- **THEN** that Challenge is canceled and leaves the list at once, and the other stays

#### Scenario: Last one canceled

- **WHEN** a Player cancels their only Pending Challenge
- **THEN** they are told "You have no pending Challenges."

#### Scenario: Cancel fails

- **WHEN** canceling a Pending Challenge fails
- **THEN** it stays in the list and the Player is told "That didn't work. Try again."

### Requirement: List waiting Rematches

Your Games SHALL list, above the Pending Challenges, the Rematches the Player offered or was offered that are still waiting for an answer, newest first. Choosing one SHALL open the ended Game, where it can be answered or canceled.

#### Scenario: Offered and received

- **WHEN** a Player who offered one Rematch and was offered another opens Your Games
- **THEN** each shows who is waiting for whom, its Board Size, and the date and time it was offered

#### Scenario: None waiting

- **WHEN** no Rematch is waiting
- **THEN** Your Games does not mention Rematches

#### Scenario: Rematches do not load

- **WHEN** the waiting Rematches cannot be read
- **THEN** the Player is told to reload the page, and their Games still show
