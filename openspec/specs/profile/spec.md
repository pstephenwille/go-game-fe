# profile Specification

## Purpose

Lets a Player see their own details and choose the name other Players see.

## Requirements

### Requirement: Show a Player's own profile

The Profile page SHALL show the signed-in Player their own email and Player Name, say that other Players see the name and not the email, and say what makes a usable name.

#### Scenario: Player with a name

- **WHEN** a Player with a Player Name opens Profile
- **THEN** they see their email, and their name ready to edit

#### Scenario: Player without a name

- **WHEN** a Player without a Player Name opens Profile
- **THEN** they see their email and an empty name box

#### Scenario: Visitor

- **WHEN** a signed-out visitor opens Profile
- **THEN** they are asked to sign in first

#### Scenario: Profile does not load

- **WHEN** the Player's name cannot be read
- **THEN** they are told to reload the page, and cannot overwrite the name they can't see

### Requirement: Choose a Player Name

A Player SHALL be able to choose and change their Player Name on the Profile page.

#### Scenario: Saved

- **WHEN** a Player enters a name and chooses Save
- **THEN** they are told that it is saved

#### Scenario: Blank name

- **WHEN** the name box is blank
- **THEN** Save cannot be chosen

#### Scenario: Long name

- **WHEN** a Player types more than 30 characters
- **THEN** the box takes only the first 30

#### Scenario: Name rejected

- **WHEN** Players rejects the name
- **THEN** they are told the rules for a name, and what they typed stays

#### Scenario: Not saved

- **WHEN** saving fails for any other reason
- **THEN** they are told to try again, and what they typed stays
