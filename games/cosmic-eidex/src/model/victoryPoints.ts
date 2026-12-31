import { assert, assertExists } from '@tabletop/common'
import * as Type from 'typebox'

export const WinningPoints = 7
export const BustScore = 100
export const PointBeforeWinning = WinningPoints - 1
const PointsPerHand = 2

export enum HandVerdict {
    // One player won every trick.
    Match = 'match',
    // The Predictor won a trick and scored just what they had announced.
    Predicted = 'predicted',
    // A player took the Jack of Ravens as a Hot Potato, so the other two score.
    HotPotato = 'hotPotato',
    // A player reached the bust score, so the other two score.
    Bust = 'bust',
    // The highest and the lowest score.
    HighAndLow = 'highAndLow',
    // Two players are level, so the third scores twice.
    LevelScores = 'levelScores'
}

// What the finish line makes of a hand that would take two players to the winning points at once.
export enum FinishLine {
    // The lower of the two falls back a point, and the higher stays.
    FallsBack = 'fallsBack',
    // The two are level, so the hand is played again.
    PlayAgain = 'playAgain',
    // All three stood a point short, so the player the hand left out takes both points.
    Chaos = 'chaos'
}

export type PlayerAward = Type.Static<typeof PlayerAward>
export const PlayerAward = Type.Object({
    playerId: Type.String(),
    // The change in victory points: a point lost at the finish line is negative.
    change: Type.Integer()
})

export type HandAwards = Type.Static<typeof HandAwards>
export const HandAwards = Type.Object({
    verdict: Type.Enum(HandVerdict),
    finishLine: Type.Optional(Type.Enum(FinishLine)),
    awards: Type.Array(PlayerAward)
})

export type HandScore = {
    readonly playerId: string
    readonly points: number
    readonly wonEveryTrick: boolean
    readonly victoryPoints: number
}

// What the characters' powers change in how a hand is judged.
export type HandTerms = {
    readonly bustScore?: number
    // Who took the Jack of Ravens as a Hot Potato.
    readonly hotPotatoTakerId?: string
    // The Predictor, when the score they announced came true.
    readonly predictorId?: string
}

export function awardHand(scores: readonly HandScore[], terms: HandTerms = {}): HandAwards {
    const { verdict, scorers } = judge(scores, terms)
    const [first, second] = scorers
    assertExists(first, 'Every hand has a scorer')
    if (second === undefined) {
        return { verdict, awards: awardsOf(scores, [first], PointsPerHand) }
    }
    if (scorers.some((scorer) => scorer.victoryPoints !== PointBeforeWinning)) {
        return { verdict, awards: awardsOf(scores, scorers, 1) }
    }
    if (scores.every((score) => score.victoryPoints === PointBeforeWinning)) {
        const leftOut = scores.filter((score) => !scorers.includes(score))
        return {
            verdict,
            finishLine: FinishLine.Chaos,
            awards: awardsOf(scores, leftOut, PointsPerHand)
        }
    }
    if (first.points === second.points) {
        return { verdict, finishLine: FinishLine.PlayAgain, awards: awardsOf(scores, [], 0) }
    }
    const lower = first.points < second.points ? first : second
    return { verdict, finishLine: FinishLine.FallsBack, awards: awardsOf(scores, [lower], -1) }
}

function awardsOf(
    scores: readonly HandScore[],
    scorers: readonly HandScore[],
    change: number
): PlayerAward[] {
    return scores.map((score) => ({
        playerId: score.playerId,
        change: scorers.includes(score) ? change : 0
    }))
}

function judge(
    scores: readonly HandScore[],
    { bustScore = BustScore, hotPotatoTakerId, predictorId }: HandTerms
): { verdict: HandVerdict; scorers: HandScore[] } {
    const matched = scores.find((score) => score.wonEveryTrick)
    if (matched !== undefined) {
        return { verdict: HandVerdict.Match, scorers: [matched] }
    }
    const predictor = scores.find((score) => score.playerId === predictorId)
    if (predictor !== undefined) {
        return { verdict: HandVerdict.Predicted, scorers: [predictor] }
    }
    if (hotPotatoTakerId !== undefined) {
        return {
            verdict: HandVerdict.HotPotato,
            scorers: scores.filter((score) => score.playerId !== hotPotatoTakerId)
        }
    }
    const bust = scores.filter((score) => score.points >= bustScore)
    if (bust.length > 0) {
        assert(bust.length === 1, 'A hand has too few points for two players to go bust')
        return {
            verdict: HandVerdict.Bust,
            scorers: scores.filter((score) => !bust.includes(score))
        }
    }
    const [highest, middle, lowest] = scores.toSorted((a, b) => b.points - a.points)
    assertExists(highest, 'Three players score a hand')
    assertExists(middle, 'Three players score a hand')
    assertExists(lowest, 'Three players score a hand')
    if (highest.points === middle.points) {
        return { verdict: HandVerdict.LevelScores, scorers: [lowest] }
    }
    if (middle.points === lowest.points) {
        return { verdict: HandVerdict.LevelScores, scorers: [highest] }
    }
    return { verdict: HandVerdict.HighAndLow, scorers: [highest, lowest] }
}
