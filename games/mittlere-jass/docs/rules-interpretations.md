# Rules interpretations

Mittlere Jass follows the rules on Pagat (https://www.pagat.com/jass/mittlere.html). Where Pagat is silent, loosely worded, or where the table chose otherwise, the implementation makes the choices below (user rulings, 2026-12-09). Each is covered by tests in `src/model/*.spec.ts` or `src/definition/*.spec.ts`.

## Table and deal

- **Three players, each for themselves.**
- **Clockwise.** Pagat plays anticlockwise. Here the deal and play go clockwise, which is more familiar to North American players. The last seat deals the first hand, so the first seat receives the first packet and leads. The deal passes to the dealer's left after each hand.
- The whole 36-card pack is dealt in packets of three, one packet to each player in turn, until everyone holds twelve.
- A game is twelve hands, so everyone deals four times.

## Trump

- There is no bidding. The first player who cannot follow the suit led may play any card, and that card's suit is trump for the rest of the hand. The card is a trump in its own trick, so it beats the cards played before it unless a higher trump follows.
- If nobody is ever void in the suit led, the hand has no trump and each 8 counts 8 points.

## Play

- A player must follow the suit led if they can.
- Once there is a trump, a player who holds the suit led may play a trump instead, but only one higher than every trump already in the trick. Pagat's wording is terse; this is the reading Pagat gives and the standard Swiss rule (user ruling).
- A player without the suit led may play any card, including a lower trump.
- **The Puur** (the Under of trumps) is never forced: when trumps are led and a player's only trump is the Puur, they may play any card. This only applies to a trump lead.
- The highest trump wins the trick. Without a trump in it, the highest card of the suit led wins. The trick's winner leads the next.

## Card points

- Plain suits, high to low: Ace 11, King 4, Ober 3, Under 2, Banner (10) 10, then 9, 8, 7, 6 at 0.
- Trumps, high to low: Under (Puur) 20, 9 (Nell) 14, Ace 11, King 4, Ober 3, Banner 10, then 8, 7, 6 at 0.
- The last trick earns 5 more. A hand with a trump is worth 152 + 5 = 157; one without is worth 120 + 32 (four 8s) + 5 = 157.

## Scoring

At the end of each hand, the first of these that applies is scored, and only that one:

1. A player who won every trick takes 2 sticks; each other player takes 1 potato.
2. A player who won no trick takes 2 potatoes; each other player takes 1 stick.
3. A player with 100 or more points takes 2 potatoes; each other player takes 1 stick.
4. Two players with the same points take 1 potato each; the third takes 2 sticks.
5. Otherwise the player with the middle score takes 2 potatoes; each other player takes 1 stick.

Sticks and potatoes cancel each other. A player's score is their sticks minus their potatoes.

## End of the game

- After the twelfth hand the highest score wins (user ruling; Pagat does not say). A tie for highest is a draw between those players.
