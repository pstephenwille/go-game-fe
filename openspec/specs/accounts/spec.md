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

Every page except the landing page SHALL ask a signed-out visitor to sign in, and then show the page they came for.

#### Scenario: Signed-out visitor follows a link

- **WHEN** a signed-out visitor opens a link to a Challenge and signs in
- **THEN** they see that Challenge

#### Scenario: Landing page

- **WHEN** a signed-out visitor opens the landing page
- **THEN** they are not asked to sign in

#### Scenario: Choosing to sign in

- **WHEN** a visitor chooses Sign in and signs in
- **THEN** they see Your Games

#### Scenario: Changing their mind

- **WHEN** a visitor is asked to sign in and chooses Home instead
- **THEN** they see the landing page

### Requirement: Say when a sign-in can't be read

The site SHALL say when it can't tell who someone is, instead of showing an empty page.

#### Scenario: Offline when a sign-in is due for renewal

- **WHEN** someone who signed in earlier opens the site, and their sign-in can't be renewed because the connection is lost
- **THEN** they are told "The site didn't load. Reload the page."

#### Scenario: Connection lost with the site open

- **WHEN** a Player loses their connection while the site is open
- **THEN** they stay signed in

### Requirement: Sign out

A Player SHALL be able to sign out from any page.

#### Scenario: Player signs out

- **WHEN** a Player signs out
- **THEN** they see the landing page

#### Scenario: Notifications on

- **WHEN** a Player with Notifications on in this browser signs out
- **THEN** this browser shows no more of their Notifications until they sign in again
