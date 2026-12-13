# Design

## Decisions

- **Show every Notification.** The browser's focus and visibility signals both report the Game in view when the Player is elsewhere (covered windows, other monitors, another profile's window). A needless Notification costs less than a missed turn, and the `tag` already keeps one per Game.
