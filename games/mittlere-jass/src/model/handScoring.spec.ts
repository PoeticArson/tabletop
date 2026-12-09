import { describe, expect, it } from 'vitest'
import { scoreHand, ScoringRule, type Pile } from './handScoring.js'

function piles(...entries: [number, number][]): Pile[] {
    return entries.map(([tricks, points], index) => ({
        playerId: `p${index}`,
        tricks,
        points,
        pointCards: [],
        lastTrick: false
    }))
}

function awards(score: ReturnType<typeof scoreHand>) {
    return score.players.map((player) => [player.sticks, player.potatoes])
}

describe('scoring a hand', () => {
    it('gives 2 sticks for every trick and a potato to each other player', () => {
        const score = scoreHand(piles([12, 157], [0, 0], [0, 0]), 12)
        expect(score.rule).toBe(ScoringRule.AllTricks)
        expect(awards(score)).toEqual([
            [2, 0],
            [0, 1],
            [0, 1]
        ])
    })

    it('gives 2 potatoes for no tricks, before the 100 rule (Pagat: 121, 36, 0)', () => {
        const score = scoreHand(piles([9, 121], [3, 36], [0, 0]), 12)
        expect(score.rule).toBe(ScoringRule.NoTricks)
        expect(awards(score)).toEqual([
            [1, 0],
            [1, 0],
            [0, 2]
        ])
    })

    it('gives 2 potatoes for 100 points or more', () => {
        const score = scoreHand(piles([8, 100], [2, 30], [2, 27]), 12)
        expect(score.rule).toBe(ScoringRule.HundredPoints)
        expect(awards(score)).toEqual([
            [0, 2],
            [1, 0],
            [1, 0]
        ])
    })

    it('gives a potato to each of two tied players and 2 sticks to the third', () => {
        const score = scoreHand(piles([4, 40], [4, 77], [4, 40]), 12)
        expect(score.rule).toBe(ScoringRule.Tie)
        expect(awards(score)).toEqual([
            [0, 1],
            [2, 0],
            [0, 1]
        ])
    })

    it('otherwise gives the middle score 2 potatoes', () => {
        const score = scoreHand(piles([4, 60], [4, 30], [4, 67]), 12)
        expect(score.rule).toBe(ScoringRule.MiddleScore)
        expect(awards(score)).toEqual([
            [0, 2],
            [1, 0],
            [1, 0]
        ])
    })
})
