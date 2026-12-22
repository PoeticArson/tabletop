import { card, Rank, Suits, suitOf } from '../components/cards.js'

const PipValues: ReadonlyMap<Rank, number> = new Map([
    [Rank.Two, 2],
    [Rank.Three, 3],
    [Rank.Four, 4],
    [Rank.Five, 5],
    [Rank.Six, 6],
    [Rank.Seven, 7],
    [Rank.Eight, 8],
    [Rank.Nine, 9],
    [Rank.Ten, 10]
])

// Gallardo: a 2, a 4 with one lower card of its suit, a 6 with two, an 8 with three, or a 10 with
// four (five-card low guards count, a ruling).
function holdsLowGuard(values: readonly number[]): boolean {
    return [2, 4, 6, 8, 10].some(
        (top) => values.includes(top) && values.filter((value) => value < top).length >= top / 2 - 1
    )
}

// The number of suits in which the hand holds a low guard.
export function lowGuardSuits(hand: readonly string[]): number {
    return Suits.filter((suit) =>
        holdsLowGuard(
            hand
                .filter((cardId) => suitOf(cardId) === suit)
                .flatMap((cardId) => {
                    const value = PipValues.get(card(cardId).rank)
                    return value === undefined ? [] : [value]
                })
        )
    ).length
}
