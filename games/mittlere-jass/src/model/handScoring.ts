import * as Type from 'typebox'
import { assertExists } from '@tabletop/common'
import { CardIdSchema, HundredPoints } from '../components/cards.js'

// Pagat: the first rule that applies is scored, and only that one.
export enum ScoringRule {
    AllTricks = 'allTricks',
    NoTricks = 'noTricks',
    HundredPoints = 'hundredPoints',
    Tie = 'tie',
    MiddleScore = 'middleScore'
}

export const ScoringRuleSchema = Type.Enum(ScoringRule)

export type Pile = {
    readonly playerId: string
    readonly tricks: number
    readonly points: number
    // The cards in the player's tricks that are worth points, kept for the hand's breakdown.
    readonly pointCards: readonly string[]
    readonly lastTrick: boolean
}

export type PlayerHandScore = Type.Static<typeof PlayerHandScore>
export const PlayerHandScore = Type.Object({
    playerId: Type.String(),
    tricks: Type.Integer({ minimum: 0 }),
    points: Type.Integer({ minimum: 0 }),
    pointCards: Type.Array(CardIdSchema),
    lastTrick: Type.Boolean(),
    sticks: Type.Integer({ minimum: 0 }),
    potatoes: Type.Integer({ minimum: 0 })
})

export type HandScore = {
    readonly rule: ScoringRule
    readonly players: PlayerHandScore[]
}

type Award = { readonly sticks: number; readonly potatoes: number }

const TwoSticks: Award = { sticks: 2, potatoes: 0 }
const TwoPotatoes: Award = { sticks: 0, potatoes: 2 }
const OneStick: Award = { sticks: 1, potatoes: 0 }
const OnePotato: Award = { sticks: 0, potatoes: 1 }

export function scoreHand(piles: readonly Pile[], tricksPerHand: number): HandScore {
    const allTricks = piles.find((pile) => pile.tricks === tricksPerHand)
    if (allTricks) {
        return award(ScoringRule.AllTricks, piles, [allTricks.playerId], TwoSticks, OnePotato)
    }
    const noTricks = piles.find((pile) => pile.tricks === 0)
    if (noTricks) {
        return award(ScoringRule.NoTricks, piles, [noTricks.playerId], TwoPotatoes, OneStick)
    }
    const hundred = piles.find((pile) => pile.points >= HundredPoints)
    if (hundred) {
        return award(ScoringRule.HundredPoints, piles, [hundred.playerId], TwoPotatoes, OneStick)
    }
    const tied = piles.filter((pile) =>
        piles.some((other) => other !== pile && other.points === pile.points)
    )
    if (tied.length > 0) {
        return award(
            ScoringRule.Tie,
            piles,
            tied.map((pile) => pile.playerId),
            OnePotato,
            TwoSticks
        )
    }
    const middle = piles.toSorted((a, b) => a.points - b.points)[1]
    assertExists(middle, 'Three players have a middle score')
    return award(ScoringRule.MiddleScore, piles, [middle.playerId], TwoPotatoes, OneStick)
}

function award(
    rule: ScoringRule,
    piles: readonly Pile[],
    namedIds: readonly string[],
    named: Award,
    others: Award
): HandScore {
    return {
        rule,
        players: piles.map((pile) => ({
            playerId: pile.playerId,
            tricks: pile.tricks,
            points: pile.points,
            pointCards: [...pile.pointCards],
            lastTrick: pile.lastTrick,
            ...(namedIds.includes(pile.playerId) ? named : others)
        }))
    }
}
