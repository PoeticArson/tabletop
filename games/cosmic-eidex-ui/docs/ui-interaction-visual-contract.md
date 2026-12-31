# Cosmic Eidex UI interaction visual contract

## Seats and table

- I sit at the foot. Play runs clockwise: the next player sits on my left, the other on my right, and the trick's places follow the seats.
- At 640px wide or less the table is 740 board pixels wide and as tall as the room allows (780 to 1300), and the trick grows into the room above my hand.
- Each seat shows the name, "D" for the dealer, victory points, whether a card is buried, and cards won. My own buried card is face up to me; everyone else's is a back.

## Cards

- Faces are the scanned originals. A card named in text is a small paper chip with the index as printed (D for Queen, B for Jack) and the suit sign; its tooltip and accessible name are in English ("Queen of Hearts").
- My hand is in suit blocks with trumps last. Bottom-up hands keep the printed order.

## The turned card

- The header always shows the turned card and how the hand is played ("Hearts trumps", "Top-down", "Bottom-up").
- While cards are buried, the turned card also lies open in the middle, unless the last hand's summary is there.

## Burying and playing a card

- **Trigger:** cards I may choose are ringed in gold; the others are dimmed.
- **Click and confirm** (the default): the first press raises a card, a second press on it buries or plays it. **One click** does it at once. Dragging a card onto the table works in both.
- **Animation:** a buried card flies face down to its place beside the name plate. A played card flies face up to its place in the trick.
- **Undo** takes back a raised card before it takes back an action. It is disabled while a card is in flight.

## Cosmic Characters

- Each seat and player panel shows its character as a small card and its name. A press opens the whole card and what its power does.
- **Deciding on a power:** the prompt names the choice, with a gold button for each way to use the power and an outlined one for leaving it. Below, a line says what other powers have done to the hand so far, and which cards I gave and got; only the two players of an exchange see those cards.
- The Thief gives a card from the hand as one is buried: a press picks it and a second confirms. The Wishbone chooses from the whole pack, laid out over the table with their own cards dimmed, and then presses "Wish for". The bust score is a draft that one Undo drops.
- While the Trumphator has yet to decide, two backs lie beside the turned card.
- What has been declared stays in view at the top of the table: the Hot Potato, the bust score, and the jackpot with the cards in it.
- Exchanged cards cross the table together, face up when everyone knows them. A trick that goes to the jackpot slides there, and the jackpot slides to its winner's pile once it is won.
- The Trader and the Compass can stop being asked for the rest of the hand.
- The Grave Robber picks a card and then presses whom to rob. The Tea Party is told who gave which card, picks one for each of the others in turn, and gives both with a button; picking a card again lets it go. The Revaluator chooses from the pack, as the Wishbone does.
- A leader whose first card the Seer sees settles it before burying, and it is named in the prompt until it is played. The Seer sees the others' buried cards face up at their seats.
- An announced score, a revalued card, a devalued suit, Guggitaler and the direction of play stand at the top of the table with the other declarations. In a Guggitaler hand the Hot Potato and the bust score are not shown, as they do not count.

## Tricks

- The winning card is ringed and the winner named, then the trick slides to the winner's pile. With "Don't clear tricks" it stays until the next lead.

## End of a hand

- A summary shows each player's points from tricks, the buried card and the last trick, the score, the change in victory points, and a sentence saying why the hand paid as it did, with the finish line when it applied. It leaves the side seats in view.
- It stays until closed or until the next hand's first card, and stays once the game is over. A hand's end in the history opens the same summary.

## Player panels

- The victory points and the number still to go lead. A slice of cheese has seven holes, and one fills with the player's color for each point.

## Undo, Redo and Replay

- Both buttons sit in the header, hidden until there is something to undo or redo. Their lists describe each step in the same words as the history.
