# Mittlere Jass UI interaction visual contract

## Visual intents

### Seats

- **Order:** I sit at the foot. Play runs clockwise, both in the rules and on screen: the next player to play sits on my left, the other on my right. The trick's places follow the seats (mine at the foot, theirs leaning in from the left and right).
- **Larger screens:** the two other seats sit in the top corners, and the trick centres in the room above my seat.
- **Phones** (640px wide or less): the table is 740 board pixels wide and as tall as the room's shape allows (780 to 1300). The side seats sit below the zoom controls in the top right corner; the trick grows into the room above my hand, up to 1.6 times.

### Cards

- **Faces** are drawn, not scanned: a cream card with the index over a small suit sign in the top-left corner, the same turned in the bottom-right, and a large suit sign in the middle.
- **Card style** is each player's own option (Options → Cards: Swiss or French), Swiss by default. Swiss: acorns, shields, roses and bells as flat inline drawings, indices A K O U 10 9 8 7 6. French: clubs, spades, hearts and diamonds (acorns, shields, roses and bells in turn), indices A K Q J 10 9 8 7 6, with hearts and diamonds printed red. The style changes every place a card or suit is shown or named (faces, trump chip, history, hand summary, rules reminder) and nothing in the game itself. A card's tooltip and accessible name are its full name ("Ober of roses", or "Queen of hearts").
- **Backs** are a flat red stripe pattern inside a cream border.
- **Depth** is a flat offset shape behind each card; there are no blurred shadows or filters (docs/phone-rendering.md).

### Trumps

- The header shows "No trumps yet" until a player who cannot follow suit plays, then a chip with the suit's sign and "Roses trumps". It returns to "No trumps yet" with each new deal.
- When I cannot follow suit while there are no trumps, the action area says the card I play will make trumps.
- Once there are trumps, my hand puts them last, in trump order (Under, 9, Ace, King, Ober, 10, 8, 7, 6).

### Playing a card

- **Trigger:** it is my turn. The cards I may play are ringed in gold; the rest are dimmed.
- **Pick then play:** the first click raises a playable card (green ring); a second click on it plays it. Dragging a playable card above my seat's name plate plays it at once.
- **Looking:** keyboard focus opens any card in the hand, playable or not; a card that cannot be played is `aria-disabled` and activating it does nothing.
- **Undo** takes back a raised card before it undoes a played one.

### Tricks

- A played card flies from its hand (or a seat's backs) to its place. The trick's winning card is ringed in blue and "… won the trick" shows under it; after a moment the trick slides to the winner's pile. With "Don't clear tricks" it stays until the next card is led.
- Each seat shows its won cards as a face-down pile and a count.

### Rules reminder

- A "?" button at the right of the header. Its card (card order, card points, trumps, playing, the five hand-scoring rules in order, winning) opens while the pointer is over the button or the card, and on keyboard focus. A click or tap pins it open until a second click, Escape, or a click elsewhere, since a phone has no hover. Card and rank names follow the card style.

### End of a hand

- The hand summary opens over the table before the first card of the next hand: each player's points, tricks and award (sticks or potatoes), the rule that applied ("Cora had the middle score"), and the score sheet of every hand so far, net sticks per hand and in total. The heading and the sheet's trump column name the suit capitalised ("Hand 3 · Roses trumps").
- **Points breakdown:** each player's points open, on hover or keyboard focus, a card listing the point cards they won by suit (trumps first, each card's index and value, a total per suit), 5 for the last trick if they took it, and the total. A click or tap pins it as the rules reminder does. The summary opened from a hand's end in the history is the same component and shows the same breakdown. Closing it hides it until the next hand ends. Every hand's end in the history opens that hand's summary.

## Coexistence and precedence

- A raised card and keyboard focus: focus opens the focused card; without focus the raised card is opened.
- The rules reminder and the hand summary: both may be open; the reminder sits above.
- The hand summary and play: the summary sits over the seats while the first card of the next hand is awaited; playing that card closes it.

## Shared visual state

- **Picked card** (`pickedCard`): the card raised for play. Produced by the hand; read by the hand and the action area. It is a staged local selection, so Undo pops it first; it stops applying when the card is no longer playable, and every presented transition clears it.
- **Shown trick** (`shownTrick`): the trick drawn on the table. Derived from the displayed state; the trick animator sets it to the trick a transition ends on before the state swap so arriving cards are drawn, and to the won trick while it is swept away. History steps and Undo show the end state directly within 200ms.
- **Flying cards** (`flyingCards`): the backs of a deal in flight. Set by the deal animator for a played deal only, cleared after its animation; history shows the new hand at once.
- **Hand may shift** (`handMayShift`): whether opening a card may slide its neighbours. Set when the player picks or focuses a card; every new state clears it so dealt and played cards are laid out at once.
