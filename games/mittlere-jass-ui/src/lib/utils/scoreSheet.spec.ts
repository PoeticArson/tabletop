import { describe, expect, it } from 'vitest'
import { ActionSource } from '@tabletop/common'
import { ActionType, ScoringRule, type EndHand } from '@tabletop/mittlere-jass'
import { handChange, scoreSheet } from './scoreSheet.js'

function endHand(id: string, sticks: number[]): EndHand {
    return {
        id,
        gameId: 'g',
        source: ActionSource.System,
        type: ActionType.EndHand,
        metadata: {
            rule: ScoringRule.MiddleScore,
            players: sticks.map((count, index) => ({
                playerId: `p${index}`,
                tricks: 4,
                points: 50,
                pointCards: [],
                lastTrick: false,
                sticks: count,
                potatoes: count === 0 ? 2 : 0
            }))
        }
    }
}

const players = [
    { playerId: 'p0', sticks: 2, potatoes: 2 },
    { playerId: 'p1', sticks: 2, potatoes: 0 },
    { playerId: 'p2', sticks: 0, potatoes: 2 }
]

describe('the score sheet', () => {
    it('numbers the finished hands and totals sticks less potatoes', () => {
        const sheet = scoreSheet([endHand('a', [1, 1, 0]), endHand('b', [0, 1, 1])], players, 2)
        expect(sheet.rows.map((row) => row.hand)).toEqual([1, 2])
        expect(sheet.complete).toBe(true)
        expect(sheet.totals).toEqual({ p0: 0, p1: 2, p2: -2 })
        const first = sheet.rows[0]?.result
        expect(first && handChange(first, 'p2')).toBe(-2)
    })

    it('numbers the hands it has when earlier history is missing', () => {
        const sheet = scoreSheet([endHand('b', [0, 1, 1])], players, 3)
        expect(sheet.rows.map((row) => row.hand)).toEqual([3])
        expect(sheet.complete).toBe(false)
    })
})
