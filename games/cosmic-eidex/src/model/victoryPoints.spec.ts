import { describe, expect, it } from 'vitest'
import { awardHand, FinishLine, HandVerdict } from './victoryPoints.js'

type Three = [number, number, number]

function award(points: Three, victoryPoints: Three = [0, 0, 0], matchedBy?: number) {
    const { verdict, finishLine, awards } = awardHand(
        points.map((score, index) => ({
            playerId: `p${index}`,
            points: score,
            wonEveryTrick: index === matchedBy,
            victoryPoints: victoryPoints[index] ?? 0
        }))
    )
    return { verdict, finishLine, changes: awards.map(({ change }) => change) }
}

describe('two victory points a hand', () => {
    it('go to the highest and the lowest', () => {
        expect(award([80, 50, 27])).toEqual({
            verdict: HandVerdict.HighAndLow,
            finishLine: undefined,
            changes: [1, 0, 1]
        })
        expect(award([99, 58, 0]).changes).toEqual([1, 0, 1])
    })

    it('go to the other two when a player reaches 100', () => {
        expect(award([100, 57, 0])).toMatchObject({
            verdict: HandVerdict.Bust,
            changes: [0, 1, 1]
        })
    })

    it('both go to the third player when two are level', () => {
        expect(award([60, 60, 37])).toMatchObject({
            verdict: HandVerdict.LevelScores,
            changes: [0, 0, 2]
        })
        expect(award([97, 30, 30]).changes).toEqual([2, 0, 0])
    })

    it('go to both others when they are level below a bust', () => {
        expect(award([101, 28, 28])).toMatchObject({
            verdict: HandVerdict.Bust,
            changes: [0, 1, 1]
        })
    })

    it('both go to a Match, whatever it scores', () => {
        expect(award([150, 7, 0], [0, 0, 0], 0)).toMatchObject({
            verdict: HandVerdict.Match,
            changes: [2, 0, 0]
        })
    })
})

describe('the finish line', () => {
    it('lets one player cross it', () => {
        expect(award([80, 50, 27], [6, 6, 5])).toMatchObject({
            finishLine: undefined,
            changes: [1, 0, 1]
        })
    })

    it('drops the lower of two players who would cross together, and holds the higher', () => {
        expect(award([80, 50, 27], [6, 4, 6])).toMatchObject({
            finishLine: FinishLine.FallsBack,
            changes: [0, 0, -1]
        })
        expect(award([30, 110, 17], [6, 0, 6]).changes).toEqual([0, 0, -1])
    })

    it('replays the hand when those two are level', () => {
        expect(award([101, 28, 28], [3, 6, 6])).toMatchObject({
            finishLine: FinishLine.PlayAgain,
            changes: [0, 0, 0]
        })
    })

    it('hands both points to the player left out when all three stand at 6', () => {
        expect(award([80, 50, 27], [6, 6, 6])).toMatchObject({
            finishLine: FinishLine.Chaos,
            changes: [0, 2, 0]
        })
        expect(award([28, 101, 28], [6, 6, 6]).changes).toEqual([0, 2, 0])
    })

    it('leaves a player who takes both points alone', () => {
        expect(award([60, 60, 37], [6, 6, 6])).toMatchObject({
            finishLine: undefined,
            changes: [0, 0, 2]
        })
        expect(award([150, 7, 0], [6, 6, 6], 0).changes).toEqual([2, 0, 0])
    })
})
