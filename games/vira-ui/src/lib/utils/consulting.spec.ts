import { describe, expect, it } from 'vitest'
import { ActionSource, type GameAction } from '@tabletop/common'
import { ActionType, MachineState } from '@tabletop/vira'
import { consultableActionIds, mayConsultDiscards } from './consulting.js'

function action(id: string, type: ActionType, playerId?: string): GameAction {
    return {
        id,
        gameId: 'g',
        type,
        source: ActionSource.User,
        ...(playerId === undefined ? {} : { playerId })
    }
}

const actions = [
    action('x1', ActionType.Exchange, 'ana'),
    action('p1', ActionType.PlayCard, 'ana'),
    action('d2', ActionType.DealHand),
    action('x2', ActionType.Exchange, 'ana'),
    action('x3', ActionType.Exchange, 'bo'),
    action('v2', ActionType.Discard, 'ana')
]

describe('consulting discards', () => {
    it('lets a player see only their own exchanges and discards of the hand being played', () => {
        expect([...consultableActionIds(actions, 'ana', true)]).toEqual(['x2', 'v2'])
        expect([...consultableActionIds(actions, 'bo', true)]).toEqual(['x3'])
    })

    it('shows none once play starts, in History View or to a spectator', () => {
        expect(consultableActionIds(actions, 'ana', false).size).toBe(0)
        expect(consultableActionIds(actions, undefined, true).size).toBe(0)
    })

    it('is allowed from the declarer’s first exchange until the first card is led', () => {
        expect(mayConsultDiscards(MachineState.Exchanging)).toBe(true)
        expect(mayConsultDiscards(MachineState.OpponentsExchanging)).toBe(true)
        expect(mayConsultDiscards(MachineState.Playing)).toBe(false)
        expect(mayConsultDiscards(MachineState.Bidding)).toBe(false)
    })
})
