# Status and plan

As of 2026-12-31. How open rules are played is in [rules-interpretations.md](rules-interpretations.md); when each character acts is in [characters.md](characters.md).

## Questions waiting for an answer

1. **Predictor against Hot Potato or a bust.** The Predictor scores exactly what they announced, but also took the Hot Potato or went bust. Who scores? For now the prediction wins and pays both points.
2. **Laser not fired, with a Seer in the game.** Does the Seer see the Laser's buried card? For now yes: the card stays hidden from the Seer only once the Laser has fired.
3. **Which characters come next?** Proposed: the eight who act as cards are led and played, listed as wave 3 below.

Worth watching in the wave 2 playtest, as the rulebook left room:

- The Seer's look at the buried cards is automatic.
- The Tea Party always takes place.
- The Predictor must always announce a score.
- The Compass chooses a direction every hand, which otherwise starts clockwise.
- The Revaluator can name neither a card in hand nor their own buried card.
- On a phone, the Revaluator's card picker partly covers the other players' card counts while it is open.

## Covered so far

- **The basic game,** for three players: dealing, burying, play, scoring, the finish line and Chaos.
- **Wave 1,** interpretations accepted by the user: Trader, Trumphator, Thief, Hot Potato, Speed Trap, Jackpot, Wishbone.
- **Wave 2,** built and tested, not yet playtested by the user: Laser, Seer, Grave Robber, Tea Party, Predictor, Revaluator, Guggitaler, Compass, Black Friday.
- **The early end** of a hand once the Hot Potato's taker can no longer win every trick.
- **The table:** wide and phone layouts, one-click or click-and-confirm play, history, hand summaries, and a rules panel with the credits.
- **Prepared positions** in the harness for each decision and ending, listed in the UI's `src/scenarios/README.md`.

That is 16 of the 36 characters. New games draw only from those.

## Plan

The waves are grouped by when the characters act, and each is playtested before the next. The user has approved working this way; the lists below are proposals.

1. **Playtest wave 2** and settle the questions above.
2. **Wave 3, leading and playing cards (8):** Shyness, Suit Guy, Investigator, Sphinx, Excuse, Product Recall, Skater, Aggravator. They change what may be played, so they are best tested together.
3. **Wave 4, when a trick is complete (6):** Jiu-Jitsu, Feminist, Charity, Justice, Ultimo, Revisionist. Charity, Justice and the Revisionist can still move the Jack of Ravens, so the early end has to wait for them.
4. **Wave 5, between tricks and at the end of the hand (6):** Voyeur, Quizmaster, Zombie, Sleight of Hand, Computer, Wisdom. The Zombie also holds off the early end. The Computer and Wisdom change scores, so the Predictor's check has to count them, and two players may go bust in one hand, which needs a ruling. The Quizmaster's proposed set questions need confirming.
5. **All 36 together:** play random hands with many different casts, and read the rules texts through once more.
6. **Before release:** play through the local hosted site as separate players, swap in better card scans if there are any, then open a pull request and publish as a beta.

Clashes between powers are ruled on with the user one by one, as the characters concerned are built.
