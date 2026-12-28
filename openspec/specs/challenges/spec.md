# challenges Specification

## Purpose

Brings two Players into a Game through a link that one sends the other.

## Requirements

### Requirement: Challenge a friend

A Player SHALL be able to create a Challenge and get a link to send to a friend.

#### Scenario: Challenge created

- **WHEN** a Player challenges a friend
- **THEN** they see a link to that Challenge, and that it is waiting for the friend

#### Scenario: Copying the link by hand

- **WHEN** the Player clicks the box with the link
- **THEN** the whole link is selected

#### Scenario: Going back

- **WHEN** the Player sees the link and chooses the browser's Back button
- **THEN** they see the page they were on before "Challenge a friend", not the form

#### Scenario: Friend accepts

- **WHEN** the friend accepts while the Player is waiting
- **THEN** the Player is taken to the Game without doing anything

#### Scenario: Returning to a Challenge

- **WHEN** either Player opens the link after it was accepted
- **THEN** they are taken to the Game

### Requirement: Accept a Challenge

A Player SHALL be able to accept a Challenge by opening its link.

#### Scenario: Challenge accepted

- **WHEN** a Player opens another Player's link and accepts
- **THEN** they are taken to the Game

#### Scenario: Going back

- **WHEN** a Player accepts a Challenge and chooses the browser's Back button in the Game
- **THEN** they see the page they were on before the Challenge

#### Scenario: Acceptance fails

- **WHEN** accepting fails for any other reason than those below
- **THEN** they are told "That didn't work. Try again."

#### Scenario: Challenge does not load

- **WHEN** a Challenge cannot be read for any other reason than those below
- **THEN** they are told "The Challenge didn't load. Reload the page."

#### Scenario: Already taken

- **WHEN** a Player accepts a Challenge that someone else has accepted
- **THEN** they are told that it is taken

#### Scenario: No such Challenge

- **WHEN** a Player opens a link to a Challenge that does not exist or was canceled
- **THEN** they are told "This Challenge link is no longer active."

#### Scenario: Canceled before accepting

- **WHEN** a Player presses Accept after the creator canceled the Challenge
- **THEN** they are told "This Challenge link is no longer active."

### Requirement: Challenge a friend before signing in

A visitor SHALL be able to choose to challenge a friend, and get the link once they have signed in.

#### Scenario: Visitor signs in

- **WHEN** a visitor chooses "Challenge a friend" and signs in or signs up
- **THEN** one Challenge is created and they see its link, without choosing again

#### Scenario: Going back

- **WHEN** a visitor chooses "Challenge a friend", goes back without signing in, and later signs in from the menu
- **THEN** no Challenge is created
