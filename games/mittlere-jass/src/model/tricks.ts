import * as Type from 'typebox'
import { assert } from '@tabletop/common'
import { CardIdSchema, isPuur, isTrump, strength, suitOf, type Suit } from '../components/cards.js'

export type TrickPlay = Type.Static<typeof TrickPlay>
export const TrickPlay = Type.Object({
    playerId: Type.String(),
    cardId: CardIdSchema
})

export type Trick = Type.Static<typeof Trick>
export const Trick = Type.Object({
    leaderId: Type.String(),
    plays: Type.Array(TrickPlay)
})

export type CompletedTrick = Type.Static<typeof CompletedTrick>
export const CompletedTrick = Type.Object({
    plays: Type.Array(TrickPlay),
    winnerId: Type.String()
})

export const TricksPerHand = 12

export function legalPlays(
    hand: readonly string[],
    plays: readonly TrickPlay[],
    trump: Suit | undefined
): string[] {
    const led = plays[0]
    if (led === undefined) {
        return [...hand]
    }
    const ledSuit = suitOf(led.cardId)
    const following = hand.filter((cardId) => suitOf(cardId) === ledSuit)
    if (following.length === 0) {
        return [...hand]
    }
    if (trump === undefined) {
        return following
    }
    if (ledSuit === trump) {
        // Pagat: the Puur is never forced.
        return following.every((cardId) => isPuur(cardId, trump)) ? [...hand] : following
    }
    const highestTrump = highestTrumpIn(plays, trump)
    const overtrumps = hand.filter(
        (cardId) => isTrump(cardId, trump) && strength(cardId, trump) > highestTrump
    )
    return [...following, ...overtrumps]
}

function highestTrumpIn(plays: readonly TrickPlay[], trump: Suit): number {
    return Math.max(
        0,
        ...plays
            .filter((play) => isTrump(play.cardId, trump))
            .map((play) => strength(play.cardId, trump))
    )
}

// The first card played by a player without the suit led, while there is no trump, makes its suit
// trump.
export function trumpSetBy(
    plays: readonly TrickPlay[],
    cardId: string,
    trump: Suit | undefined
): Suit | undefined {
    const led = plays[0]
    if (trump !== undefined || led === undefined) {
        return undefined
    }
    const suit = suitOf(cardId)
    return suit === suitOf(led.cardId) ? undefined : suit
}

export function trickWinner(plays: readonly TrickPlay[], trump: Suit | undefined): string {
    const [led, ...rest] = plays
    assert(led !== undefined, 'An empty trick has no winner')
    const ledSuit = suitOf(led.cardId)
    let winner = led
    for (const play of rest) {
        if (beats(play.cardId, winner.cardId, ledSuit, trump)) {
            winner = play
        }
    }
    return winner.playerId
}

function beats(challenger: string, best: string, ledSuit: Suit, trump: Suit | undefined): boolean {
    if (isTrump(challenger, trump)) {
        return !isTrump(best, trump) || strength(challenger, trump) > strength(best, trump)
    }
    if (isTrump(best, trump)) {
        return false
    }
    return suitOf(challenger) === ledSuit && strength(challenger, trump) > strength(best, trump)
}
