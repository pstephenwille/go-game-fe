# Spec Delta

## ADDED Requirements

### Requirement: Explain Situational Superko

A Placement that would break Situational Superko SHALL be refused with the reason, without being sent.

#### Scenario: Retaking at once

- **WHEN** a Player chooses a Point where their Stone would return the Board to an earlier state with the same Player's turn next
- **THEN** they are told "That Placement would repeat an earlier Board.", nothing is sent, and it is still their turn
