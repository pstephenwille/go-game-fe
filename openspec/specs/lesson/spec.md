# lesson Specification

## Purpose

Teaches someone new to Go what Liberties are and how Stones are captured.

## Requirements

### Requirement: Teach Liberties and Capture

The lesson SHALL be open to everyone, with or without an account. It SHALL show one step at a time on a 9×9 Board, where the learner places Black Stones and White never moves.

#### Scenario: Liberties

- **WHEN** the learner places a Stone on one of the four Liberties of a White Stone
- **THEN** they are told "Now it has three." and can go to the next step

#### Scenario: Capture

- **WHEN** the learner takes a White Stone's last Liberty
- **THEN** the Stone is removed, and they are told "You captured it."

#### Scenario: Strings

- **WHEN** the learner takes the last Liberty of two connected White Stones
- **THEN** both are removed, and the lesson ends with "Challenge a friend"

#### Scenario: Another Point

- **WHEN** the learner chooses any other Point
- **THEN** no Stone is placed, they are told why, and they can try again

#### Scenario: Rules engine doesn't load

- **WHEN** the rules engine can't be loaded
- **THEN** the lesson says "The lesson didn't load. Reload the page."

### Requirement: Lead people to the lesson

The landing page, and the page where a friend accepts a Challenge, SHALL link to the lesson.

#### Scenario: From a Challenge

- **WHEN** a friend opens the lesson from a Challenge
- **THEN** it opens in a new tab, so the Challenge stays open
