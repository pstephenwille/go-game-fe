# navigation Specification

## Purpose

Takes a Player around the site from any page, on a phone or a computer.

## Requirements

### Requirement: Nav menu

Every page SHALL offer a menu with Home and, for a signed-in Player, Profile and Sign out, or for a visitor, Sign in.

#### Scenario: Going home

- **WHEN** a Player chooses Home from any page
- **THEN** they see the home page

#### Scenario: Opening the profile

- **WHEN** a Player chooses Profile from any page
- **THEN** they see their profile

#### Scenario: Visitor

- **WHEN** a signed-out visitor opens the menu
- **THEN** it offers Sign in, and neither Profile nor Sign out

#### Scenario: Wide screen

- **WHEN** a Player opens a page on a computer-sized screen
- **THEN** every menu choice is in view

#### Scenario: Narrow screen

- **WHEN** a Player opens a page on a phone-sized screen
- **THEN** the choices are hidden until they open the menu

#### Scenario: Keyboard

- **WHEN** a Player opens the menu on a narrow screen and presses Escape
- **THEN** it closes, and the Menu button has focus

### Requirement: Fit the screen

Every page SHALL fit a phone-sized screen without scrolling sideways.

#### Scenario: Phone

- **WHEN** a Player opens any page on a screen 360 pixels wide
- **THEN** nothing extends past its sides
