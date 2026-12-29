# play Specification

## Purpose

Shows a Game to its two Players and lets them place Stones. Gameplay decides whether a Placement is accepted.

## Requirements

### Requirement: Show a Game

A Game's page SHALL show its Board, every Stone on it, the Player's own Color and whose turn it is.

#### Scenario: New Game

- **WHEN** Black opens a Game with no Moves
- **THEN** they see an empty 9×9 Board with its Star Points, that they play Black, and that it is their turn

#### Scenario: Game in progress

- **WHEN** a Player opens a Game with Moves
- **THEN** every Stone is shown on its Point, in its Color

#### Scenario: Game not ready yet

- **WHEN** a Player opens a Game that has only just started and does not exist yet
- **THEN** it appears once it does

#### Scenario: Game late to start

- **WHEN** 30 seconds have passed and a Game that was started still doesn't exist
- **THEN** its Players are told that it is taking longer than usual, and it opens by itself once it exists

#### Scenario: Failed Start

- **WHEN** the Game still doesn't exist 20 hours after its Challenge was accepted
- **THEN** its Players are told that it was called off, and to create a new Challenge

#### Scenario: Not their Game

- **WHEN** anyone else opens the Game, or no such Game exists
- **THEN** they are told so, and no Board is shown

#### Scenario: Rules engine doesn't load

- **WHEN** the rules engine can't be loaded
- **THEN** the page says "The Game didn't load. Reload the page."

### Requirement: Place a Stone

A Player SHALL be able to place a Stone on an empty Point on their turn. The page SHALL check the Placement with the rules engine before sending it.

#### Scenario: Legal Placement

- **WHEN** a Player chooses an empty Point on their turn
- **THEN** their Stone is shown there, and it is the opponent's turn

#### Scenario: Point already occupied

- **WHEN** a Player chooses an occupied Point on their turn
- **THEN** they are told why they can't, and nothing is sent

#### Scenario: Opponent's turn

- **WHEN** a Player chooses a Point on the opponent's turn
- **THEN** nothing is sent

#### Scenario: Placement rejected

- **WHEN** Gameplay rejects a Placement
- **THEN** the page tells the Player and shows the Game as Gameplay has it

#### Scenario: Keyboard

- **WHEN** a Player moves to a Point and chooses it with the keyboard alone
- **THEN** their Stone is placed there

### Requirement: Show Stones live

The opponent's Stones SHALL appear without reloading the page, each exactly once and in order.

#### Scenario: Opponent places a Stone

- **WHEN** the opponent places a Stone
- **THEN** it appears on the Board, and it is the Player's turn

#### Scenario: Same Stone announced twice

- **WHEN** a Stone that is already shown is announced again
- **THEN** the Board does not change

#### Scenario: Connection lost

- **WHEN** the connection drops and the opponent places a Stone before it is back
- **THEN** the Player is told that the page is reconnecting, and the Stone appears once it has

#### Scenario: Still not connected

- **WHEN** the page tries to connect again and fails
- **THEN** it waits half a second before the next try, then twice as long each time, up to 10 seconds

#### Scenario: Outage

- **WHEN** the Game can't be read for a reason other than that it doesn't exist or isn't the Player's
- **THEN** the page keeps trying, and never says that there is no such Game

### Requirement: Show dead Stones

The Board SHALL show which Stones are marked dead, and which were removed as dead.

#### Scenario: Marked dead

- **WHEN** a Stone is chosen or proposed as dead
- **THEN** it stays on the Board with a cross on it, in a Color that stands out

#### Scenario: Removed

- **WHEN** an Acceptance ends the Game
- **THEN** each Dead Stone stays visible on its Point, faded, in its own Color

### Requirement: Confirm a Placement made by touch

Touching an empty Point on the Player's turn SHALL preview their Stone there. Touching the same Point again SHALL place it.

#### Scenario: First touch

- **WHEN** a Player touches an empty Point on their turn
- **THEN** a faint Stone of their Color is shown there, they are told to tap again to place it, and nothing is sent

#### Scenario: Second touch on the same Point

- **WHEN** they touch that Point again
- **THEN** their Stone is placed there

#### Scenario: Second touch on another Point

- **WHEN** they touch a different empty Point instead
- **THEN** the faint Stone moves there, and nothing is sent

#### Scenario: Mouse or keyboard

- **WHEN** a Player chooses a Point with a mouse or the keyboard
- **THEN** their Stone is placed without a second step

#### Scenario: Opponent's turn

- **WHEN** a Player touches a Point on the opponent's turn
- **THEN** no faint Stone is shown

### Requirement: Preview under the mouse

On the Player's turn, an empty Point under the mouse SHALL show a faint Stone of their Color.

#### Scenario: Player's turn

- **WHEN** a Player moves the mouse over an empty Point on their turn
- **THEN** a faint Stone of their Color is shown there

#### Scenario: Opponent's turn

- **WHEN** a Player moves the mouse over an empty Point on the opponent's turn
- **THEN** no faint Stone is shown

### Requirement: Mark the last Stone

The Board SHALL mark the last Stone placed, and no other.

#### Scenario: Another Stone is placed

- **WHEN** either Player places a Stone
- **THEN** the mark moves to it

#### Scenario: New Game

- **WHEN** a Game has no Moves
- **THEN** nothing is marked

#### Scenario: Screen reader

- **WHEN** a Player reaches the last Stone with a screen reader
- **THEN** they are told that it was the last one placed

### Requirement: Show the turn in the tab title

While a Game is open, the browser tab's title SHALL say when it is the Player's turn.

#### Scenario: Player's turn

- **WHEN** it becomes the Player's turn
- **THEN** the title says "Your turn"

#### Scenario: Opponent's turn

- **WHEN** it becomes the opponent's turn
- **THEN** the title no longer says so

#### Scenario: Leaving the Game

- **WHEN** the Player leaves the Game's page on their turn
- **THEN** the title no longer says so

### Requirement: Remove captured Stones

Captured Stones SHALL leave the Board on both Players' pages without reloading.

#### Scenario: Player captures

- **WHEN** a Player's Placement takes the last Liberty of the opponent's Stones
- **THEN** those Stones disappear

#### Scenario: Opponent captures

- **WHEN** the opponent's Placement takes the last Liberty of the Player's Stones
- **THEN** those Stones disappear

#### Scenario: Reloading

- **WHEN** a Player reloads the page after a Capture
- **THEN** the captured Stones are still gone

#### Scenario: Playing there again

- **WHEN** a Player chooses a Point whose Stone was captured, on their turn
- **THEN** their Stone is placed there

### Requirement: Explain Self-Capture

A Placement that would be a Self-Capture SHALL be refused with the reason, without being sent.

#### Scenario: Self-Capture

- **WHEN** a Player chooses a Point where their Stones would have no Liberties
- **THEN** they are told "That Placement would leave your Stones with no Liberties.", nothing is sent, and it is still their turn

### Requirement: Explain Situational Superko

A Placement that would break Situational Superko SHALL be refused with the reason, without being sent.

#### Scenario: Retaking at once

- **WHEN** a Player chooses a Point where their Stone would return the Board to an earlier state with the same Player's turn next
- **THEN** they are told "That Placement would repeat an earlier Board.", nothing is sent, and it is still their turn

### Requirement: Send each Move once

While a Move is being sent, the page SHALL send no other.

#### Scenario: Double-click

- **WHEN** a Player double-clicks an empty Point
- **THEN** one Placement is sent

### Requirement: Never go back to an older Game

The page SHALL NOT remove a Move it already shows.

#### Scenario: Outdated read

- **WHEN** a Stone is announced while the Game is being read, and the read's reply lacks it
- **THEN** the Stone stays on the Board

#### Scenario: Stone placed while the page opens

- **WHEN** the page opens a Game
- **THEN** it connects before it reads, so that no Move falls between the two

### Requirement: Pass

A Player SHALL be able to pass on their turn, without confirming.

#### Scenario: Player passes

- **WHEN** a Player chooses Pass on their turn
- **THEN** the Board does not change, and they are told "You passed. It's your friend's turn."

#### Scenario: Opponent passes

- **WHEN** the opponent passes
- **THEN** the Player is told "Your friend passed. It's your turn."

#### Scenario: Opponent's turn

- **WHEN** it is the opponent's turn
- **THEN** Pass and Resign cannot be chosen

#### Scenario: Pass rejected

- **WHEN** Gameplay rejects a Pass
- **THEN** the page tells the Player and shows the Game as Gameplay has it

### Requirement: Say what follows when both pass

While a Player can pass, the page SHALL show below Pass what happens when both do.

#### Scenario: No Dispute yet

- **WHEN** a Player opens a Game that has not ended and has no Dispute
- **THEN** they see "When you both pass, Black proposes which White Stones are dead."

#### Scenario: After a Dispute

- **WHEN** a Player opens a Game that has not ended and has a Dispute
- **THEN** they see "After the Dispute, every Stone left on the Board counts when you both pass."

### Requirement: Explain a proposal or answer that isn't accepted

A Dead Stone Proposal, an Acceptance or a Dispute that Gameplay rejects SHALL be explained.

#### Scenario: Rejected

- **WHEN** Gameplay rejects one of them
- **THEN** the page tells the Player which was not accepted, and they can send it again

### Requirement: Resign

A Player SHALL be able to resign on their turn, after confirming.

#### Scenario: Asked to confirm

- **WHEN** a Player chooses Resign on their turn
- **THEN** they are asked "Are you sure?", and nothing is sent

#### Scenario: Confirmed

- **WHEN** they confirm
- **THEN** they are told "You resigned. Your friend won."

#### Scenario: Changed their mind

- **WHEN** they cancel instead
- **THEN** nothing is sent, and it is still their turn

#### Scenario: Opponent resigns

- **WHEN** the opponent resigns
- **THEN** the Player is told "Your friend resigned. You won!"

#### Scenario: Resignation rejected

- **WHEN** Gameplay rejects a Resignation
- **THEN** the page tells the Player and shows the Game as Gameplay has it

### Requirement: Show that a Game has ended

Once a Game has ended, the page SHALL say so, and SHALL let neither Player make a Move.

#### Scenario: Both Players passed

- **WHEN** Black passes and then White passes, and there has been no Dispute
- **THEN** the Game goes on, and Black is asked for a Dead Stone Proposal

#### Scenario: Dead Stones agreed

- **WHEN** an Acceptance leaves no marked Stones to answer
- **THEN** both are told who won

#### Scenario: Both Players passed after a Dispute

- **WHEN** Black passes and then White passes after a Dispute
- **THEN** both are told who won

#### Scenario: Black passes last

- **WHEN** White passes and then Black passes
- **THEN** the Game continues, and it is White's turn

#### Scenario: No more Moves

- **WHEN** a Game has ended
- **THEN** choosing a Point sends nothing, no Stone is previewed, and the buttons and the text below them are gone

#### Scenario: Reloading

- **WHEN** a Player opens a Game that has already ended
- **THEN** they see how it ended

#### Scenario: Tab title

- **WHEN** a Game has ended
- **THEN** the tab's title does not say "Your turn"

### Requirement: Show who won

A Game that ended by Passes SHALL show each Player who won and by how much.

#### Scenario: Winner

- **WHEN** a Game ends by Passes and the Player's score is 2.5 higher
- **THEN** they are told "You won by 2.5 points."

#### Scenario: Loser

- **WHEN** a Game ends by Passes and the opponent's score is 2.5 higher
- **THEN** the Player is told "Your friend won by 2.5 points."

#### Scenario: Reloading

- **WHEN** a Player opens a Game that has already ended by Passes
- **THEN** they see the result

### Requirement: Show how the score was reached

A Game that ended by Passes SHALL show each Player's Stones, surrounded Points, Komi and total, and mark each surrounded Point with the Color it counts toward.

#### Scenario: Score table

- **WHEN** a Game ends by Passes
- **THEN** both Players see the same table

#### Scenario: Marked Points

- **WHEN** a Game ends by Passes
- **THEN** each surrounded Point has a small square in its Color, and other empty Points have none

#### Scenario: Screen reader

- **WHEN** a Player reaches a marked Point with a screen reader
- **THEN** they are told which Color it counts toward

#### Scenario: Resignation

- **WHEN** a Game ends by Resignation
- **THEN** the winner is named, with no score and no marked Points

#### Scenario: Game in progress

- **WHEN** a Game has not ended
- **THEN** no score is shown

### Requirement: Show who the opponent is

A Game's page SHALL call the opponent by their Player Name, or "your friend" if they have none, wherever it mentions them.

#### Scenario: Beside the Board

- **WHEN** a Player who plays Black opens a Game against Ada.Lovelace
- **THEN** they see "You play Black against Ada.Lovelace."

#### Scenario: Messages

- **WHEN** it is Ada.Lovelace's turn, or Ada.Lovelace passes, resigns or wins
- **THEN** the messages say "Ada.Lovelace" instead of "your opponent", as in "It's Ada.Lovelace's turn."

#### Scenario: Opponent without a name

- **WHEN** the opponent has no Player Name
- **THEN** the page says "You play Black against your friend." and "Your friend passed. It's your turn."

#### Scenario: Name not available

- **WHEN** the name has not arrived or cannot be read
- **THEN** the opponent is "your friend", and the Game can be played

### Requirement: Offer a Rematch after Game End

A Game's page SHALL let either Player offer their Opponent a Rematch once the Game has ended, however it ended and whatever became of earlier Rematches. While a Rematch is waiting for an answer, or the Game ended less than 5 minutes ago, it SHALL follow the latest Rematch without a reload.

#### Scenario: Game in progress

- **WHEN** a Game has not ended
- **THEN** no Rematch is offered

#### Scenario: Offering

- **WHEN** a Player presses Rematch
- **THEN** they see "Waiting for Ada.Lovelace to answer your Rematch." and can cancel it

#### Scenario: Opponent sees the offer

- **WHEN** a Player has the ended Game open and their Opponent offers a Rematch
- **THEN** they see "Ada.Lovelace offers you a Rematch." with Accept and Decline

#### Scenario: Accepted

- **WHEN** the Opponent accepts, or both Players offer one
- **THEN** both Players who are on the page are taken to the new Game

#### Scenario: Declined

- **WHEN** the Opponent declines
- **THEN** the page says who declined until another Rematch is offered, and either Player can offer one

#### Scenario: Opponent acts first

- **WHEN** a Player answers or cancels a Rematch just after the Opponent canceled or accepted it
- **THEN** they see what the Opponent did, with no error

#### Scenario: Opening an ended Game again

- **WHEN** a Player opens an ended Game whose Rematch was already accepted
- **THEN** they stay on it, and can offer another

#### Scenario: Request fails

- **WHEN** a request about a Rematch fails
- **THEN** the Player is told "That didn't work. Try again."

#### Scenario: Old Game

- **WHEN** a Game ended more than 5 minutes ago and no Rematch is waiting
- **THEN** its page looks for a Rematch only when it opens and when the Player returns to its tab

#### Scenario: Rematches can't be read

- **WHEN** the latest Rematch cannot be read
- **THEN** the ended Game still shows, without a Rematch button

### Requirement: Replay a Game

The Game page SHALL let each Player step through the Moves already made, during the Game and after it ends, with First, Back, Forward and Latest or the left and right arrow keys. Only that Player's own view SHALL change.

#### Scenario: Earlier Move

- **WHEN** a Player steps back
- **THEN** the Board, the marked last Stone and the captured counts are as they were after that Move, and the page says "Move 2 of 3"

#### Scenario: Move without a Stone

- **WHEN** the Move shown places no Stone
- **THEN** the page says what it was, such as "White passed."

#### Scenario: Player's turn

- **WHEN** it is the Player's turn and they are at an earlier Move
- **THEN** they cannot make a Move, and are told "Go to the latest Move to make yours."

#### Scenario: Opponent moves

- **WHEN** the opponent moves while the Player is at an earlier Move
- **THEN** the Board stays where it is, and the page says "There's a new Move." until the Player returns to the latest one

#### Scenario: Ended Game

- **WHEN** a Player steps back in a Game that has ended
- **THEN** no Points are marked as counting toward a score, and a Rematch is still offered

#### Scenario: Holding an arrow key

- **WHEN** a Player holds the left or right arrow key
- **THEN** the Moves step by quickly at a steady rate, until the key is released or there are no more Moves that way

#### Scenario: Pressing the other arrow key

- **WHEN** a Player holds one arrow key and presses the other
- **THEN** the Moves step by the other way

#### Scenario: Alt, Ctrl, Cmd or Shift held too

- **WHEN** a Player presses an arrow key while holding Alt, Ctrl, Cmd or Shift
- **THEN** the Move shown does not change

#### Scenario: Typing

- **WHEN** a Player presses an arrow key while typing
- **THEN** the Move shown does not change

#### Scenario: No Moves yet

- **WHEN** no Move has been made
- **THEN** the page offers no Replay

### Requirement: Download an ended Game

An ended Game's page SHALL let both Players download the Game as an SGF file, which other Go tools can open.

#### Scenario: Scored Game

- **WHEN** a Player presses "Download SGF" on a Game that ended with a score
- **THEN** they get a file with both Player Names, the date the Game started, the Board Size, Komi, the AGA rules, the result, and every Placement and Pass

#### Scenario: Resignation

- **WHEN** the Game ended with a Resignation
- **THEN** the file says who won by Resignation

#### Scenario: Dead Stones

- **WHEN** the Game had a Dead Stone Proposal, an Acceptance or a Dispute
- **THEN** the file leaves those Moves out, and its result still reflects them

#### Scenario: Player without a name

- **WHEN** a Player has no Player Name, or it cannot be read
- **THEN** the file leaves that name out

#### Scenario: Game in progress

- **WHEN** the Game has not ended
- **THEN** the page offers no download
