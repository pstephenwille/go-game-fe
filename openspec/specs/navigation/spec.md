# navigation Specification

## Purpose

Takes a Player around the site from any page, on a phone or a computer.

## Requirements

### Requirement: Nav menu

Every page SHALL offer a menu: for a signed-in Player, Home, Your Games, Help Agent, Profile and Sign out; for a visitor, Home, Help Agent and Sign in.

#### Scenario: Going home

- **WHEN** a Player or a visitor chooses Home from any page
- **THEN** they see the landing page

#### Scenario: Opening Your Games

- **WHEN** a Player chooses Your Games from any page
- **THEN** they see their Games

#### Scenario: Opening the profile

- **WHEN** a Player chooses Profile from any page
- **THEN** they see their profile

#### Scenario: Visitor

- **WHEN** a signed-out visitor opens the menu
- **THEN** it offers Home, Help Agent and Sign in, and no choice meant for Players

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
