# accounts Specification

## Purpose

Lets people get an account and sign in. Players' `player-identity` spec says what an account is.

## Requirements

### Requirement: Sign up

Anyone SHALL be able to create an account with an email address, a password and the code sent to that address.

#### Scenario: Code entered

- **WHEN** someone signs up and enters the code they were sent
- **THEN** they are signed in

#### Scenario: Code not entered

- **WHEN** someone signs up and later signs in without having entered the code
- **THEN** they are asked for it, and are not signed in

### Requirement: Require signing in

Every page SHALL ask a signed-out visitor to sign in, and then show the page they came for.

#### Scenario: Signed-out visitor follows a link

- **WHEN** a signed-out visitor opens a link to a Challenge and signs in
- **THEN** they see that Challenge

### Requirement: Sign out

A Player SHALL be able to sign out from any page.

#### Scenario: Player signs out

- **WHEN** a Player signs out
- **THEN** they see the sign-in screen
