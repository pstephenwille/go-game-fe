# Spec Delta

## MODIFIED Requirements

### Requirement: Require signing in

Every page except the home page SHALL ask a signed-out visitor to sign in, and then show the page they came for.

#### Scenario: Signed-out visitor follows a link

- **WHEN** a signed-out visitor opens a link to a Challenge and signs in
- **THEN** they see that Challenge

#### Scenario: Home page

- **WHEN** a signed-out visitor opens the home page
- **THEN** they are not asked to sign in

#### Scenario: Choosing to sign in

- **WHEN** a visitor chooses Sign in and signs in
- **THEN** they see their own home page

#### Scenario: Changing their mind

- **WHEN** a visitor is asked to sign in and chooses Home instead
- **THEN** they see the landing page

### Requirement: Sign out

A Player SHALL be able to sign out from any page.

#### Scenario: Player signs out

- **WHEN** a Player signs out
- **THEN** they see the landing page
