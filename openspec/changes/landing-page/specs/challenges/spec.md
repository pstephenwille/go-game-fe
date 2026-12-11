# Spec Delta

## ADDED Requirements

### Requirement: Challenge a friend before signing in

A visitor SHALL be able to choose to challenge a friend, and get the link once they have signed in.

#### Scenario: Visitor signs in

- **WHEN** a visitor chooses "Challenge a friend" and signs in or signs up
- **THEN** one Challenge is created and they see its link, without choosing again

#### Scenario: Going back

- **WHEN** a visitor chooses "Challenge a friend", goes back without signing in, and later signs in from the menu
- **THEN** no Challenge is created
