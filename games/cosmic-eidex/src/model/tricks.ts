import { assert } from '@tabletop/common'
import * as Type from 'typebox'
import {
    CardIdSchema,
    isTrump,
    isTrumpJack,
    strength,
    suitOf,
    trumpOf,
    type PlayMode,
    type RevaluedCard
} from '../components/cards.js'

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
    winnerId: Type.String(),
    // Its cards went to the jackpot. The trick is still won, with the lead to the next.
    toJackpot: Type.Optional(Type.Literal(true))
})

export function legalPlays(
    hand: readonly string[],
    plays: readonly TrickPlay[],
    mode: PlayMode,
    revalued?: RevaluedCard
): string[] {
    const led = plays[0]
    if (led === undefined) {
        return [...hand]
    }
    const ledSuit = suitOf(led.cardId)
    const follows = (cardId: string) => suitOf(cardId) === ledSuit
    if (trumpOf(mode) === undefined) {
        return hand.some(follows) ? hand.filter(follows) : [...hand]
    }
    if (isTrump(led.cardId, mode)) {
        // The Jack of trumps need not follow, so holding it alone forces nothing.
        const mustFollow = hand.some((cardId) => follows(cardId) && !isTrumpJack(cardId, mode))
        return mustFollow ? hand.filter(follows) : [...hand]
    }
    if (hand.every((cardId) => isTrump(cardId, mode))) {
        return [...hand]
    }
    // Trumping is always allowed, but undertrumping only to a hand of nothing but trumps.
    const trumps = plays.filter((play) => isTrump(play.cardId, mode))
    const mayTrump = (cardId: string) =>
        isTrump(cardId, mode) && trumps.every((play) => beats(cardId, play.cardId, mode, revalued))
    const canFollow = hand.some(follows)
    return hand.filter(
        (cardId) => mayTrump(cardId) || (canFollow ? follows(cardId) : !isTrump(cardId, mode))
    )
}

export function trickWinner(
    plays: readonly TrickPlay[],
    mode: PlayMode,
    revalued?: RevaluedCard
): string {
    const [led, ...rest] = plays
    assert(led !== undefined, 'An empty trick has no winner')
    return rest.reduce(
        (best, play) => (beats(play.cardId, best.cardId, mode, revalued) ? play : best),
        led
    ).playerId
}

// The best card so far is of the suit led or a trump, so a card of its suit beats it by strength
// and a card of another suit only by being a trump.
function beats(challenger: string, best: string, mode: PlayMode, revalued?: RevaluedCard): boolean {
    return suitOf(challenger) === suitOf(best)
        ? strength(challenger, mode, revalued) > strength(best, mode, revalued)
        : isTrump(challenger, mode)
}
