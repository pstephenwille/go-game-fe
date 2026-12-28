# navigation Specification

## Purpose

Takes a Player around the site from any page, on a phone or a computer.

## Requirements

### Requirement: Nav menu

Every page SHALL offer a menu: for a signed-in Player, Home, Your Games, Help Bot, Profile and Sign out; for a visitor, Home, Help Bot and Sign in.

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
- **THEN** it offers Home, Help Bot and Sign in, and no choice meant for Players

#### Scenario: Wide screen

- **WHEN** a Player opens a page on a computer-sized screen
- **THEN** every menu choice is in view

#### Scenario: Narrow screen

- **WHEN** a Player opens a page on a phone-sized screen
- **THEN** the choices are hidden until they open the menu

#### Scenario: Keyboard

- **WHEN** a Player opens the menu on a narrow screen and presses Escape
- **THEN** it closes, and the Menu button has focus

### Requirement: Say when an address leads nowhere

The site SHALL say so when no page has the address someone opened.

#### Scenario: Unknown address

- **WHEN** someone opens an address that no page has
- **THEN** they are told "There is no such page."

### Requirement: Try again when something can't be fetched

The site SHALL try three more times to fetch what a page shows before it says that it didn't load, unless the service refuses.

#### Scenario: Service not reached

- **WHEN** a service can't be reached, or has an error of its own
- **THEN** the site tries three more times, waiting longer each time, and then says that it didn't load

#### Scenario: Service refuses

- **WHEN** a service refuses the request
- **THEN** the site says so at once, without trying again

### Requirement: Fit the screen

Every page SHALL fit a phone-sized screen without scrolling sideways.

#### Scenario: Phone

- **WHEN** a Player opens any page on a screen 360 pixels wide
- **THEN** nothing extends past its sides
