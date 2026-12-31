# Cosmic Eidex harness scenarios

Written by `node scripts/build-scenarios.mjs` after building the logic package. Cards are played at random, so the play itself is not sensible; what each position shows is how the hand ends.

In every "next" scenario one card ends the hand: play it and the summary opens.

| Menu name         | Position                    | What should happen                                                 |
| ----------------- | --------------------------- | ------------------------------------------------------------------ |
| Bury top down     | An Ace was turned           | The header says Top-down; hands sort without trumps                |
| Bury bottom up    | A 6 was turned              | The header says Bottom-up; hands keep the printed order            |
| Mid hand          | The sixth trick of hand 4   | Only legal cards can be chosen; the history opens hand 3's summary |
| High and low next | Last card                   | The highest and lowest scores take one point each                  |
| Bust next         | Last card                   | A player reaches 100, and the other two take one point each        |
| Level scores next | Last card                   | Two players are level, and the third takes both points             |
| Match next        | Last card                   | One player has won every trick and takes both points               |
| Falls back next   | Last card, two players at 6 | The lower of the two falls back to 5                               |
| Play again next   | Last card, two players at 6 | They are level: no points change and the same player deals again   |
| Chaos next        | Last card, all at 6         | The player left out takes both points and wins                     |
| Game won next     | Last card                   | A player reaches 7 and the game ends                               |

## Cosmic Characters

| Menu name                    | Position                                         | What should happen                                                                             |
| ---------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Trader decides               | Before burying                                   | An offer goes to one player, who accepts or refuses; whole hands change places                 |
| Trader between tricks        | After the fourth trick                           | The same offer, and "Don't ask again this hand"                                                |
| Trumphator decides           | Another player dealt                             | Two of the dealer's cards lie face down; turning one changes trumps                            |
| Trumphator who dealt decides | The Trumphator dealt                             | May also look at the third card first                                                          |
| Thief decides                | Another player dealt                             | Choose a card to give for the turned one                                                       |
| Thief who dealt decides      | The Thief holds the turned card                  | The holder of the 6 of trumps (or its counterpart) must take it                                |
| Hot potato decides           | Before burying                                   | Once declared, the table shows it and the Jack of Ravens can't be buried                       |
| Hot potato taken next        | A trick is about to give away the Jack of Ravens | Its taker can no longer win every trick, so the hand ends early; the others get one point each |
| Speed trap decides           | Before burying                                   | The table shows the limit chosen                                                               |
| Speed trap bust next         | Last card                                        | A player goes bust at 80                                                                       |
| Jackpot decides              | Before burying                                   | The named 7 can't be buried; tricks of Ravens and Lizards go to the jackpot                    |
| Jackpot won next             | The winning 7 is in this trick                   | The jackpot goes to whoever takes the trick                                                    |
| Jackpot hand ends next       | Last card                                        | The summary has a Jackpot column                                                               |
| Laser decides                | Before burying, another player leads             | Buries for the others at random; their first lead is drawn too                                 |
| Lead for the seer            | The leader, before burying                       | Settle the first lead, then bury; the lead can't be buried                                     |
| Seer buries                  | The others have buried                           | Their buried cards and the lead are named and shown at the seats                               |
| Grave robber decides         | After burying                                    | Choose a card, then whom to rob                                                                |
| Tea party gets cards         | After burying                                    | Both others give a card                                                                        |
| Tea party gives cards        | Both cards are in hand                           | Choose a card for each of the others                                                           |
| Predictor decides            | After burying                                    | The table shows the score announced                                                            |
| Prediction met next          | Last card                                        | The score comes true and pays both points                                                      |
| Revaluator decides           | After burying                                    | Choose from the pack; the table shows the card revalued                                        |
| Guggitaler decides           | After burying                                    | The table shows what counts                                                                    |
| Guggitaler hand ends next    | Last card                                        | The summary counts 13 points, with no last trick                                               |
| Compass decides              | After burying                                    | Choose the direction; the turn passes that way                                                 |
| Compass between tricks       | After the third trick                            | Reverse the play, keep it, or stop being asked                                                 |
| Black friday decides         | After burying                                    | Choose a suit; the table shows it                                                              |
| Black friday hand ends next  | Last card                                        | Hearts score nothing, Ravens score more                                                        |
| Wishbone decides             | Before burying                                   | Choose from the pack; the holder draws a card at random                                        |

"Play again next" is set up by hand with short hands, so its history starts at the last card and its points do not add up to 157.
