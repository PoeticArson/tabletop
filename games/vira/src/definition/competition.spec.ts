import { assertExists } from '@tabletop/common'
import { describe, expect, it } from 'vitest'
import { isEndHand } from '../actions/endHand.js'
import { BidColour, Contract } from '../components/contracts.js'
import { PinnarPerBet } from '../model/payments.js'
import { playOut, startTestGame, type TestSession } from '../util/testHelper.js'
import { ActionType } from './actions.js'
import { Deals } from './config.js'
import { MachineState } from './states.js'

// Forehand bids begär, names their first card's suit and keeps their cards; everyone else passes
// and keeps theirs.
function playHand(session: TestSession) {
    const forehand = session.activePlayerId()
    session.act(forehand, ActionType.Bid, {
        bid: { contract: Contract.Begar, colour: BidColour.Plain }
    })
    session.act(session.activePlayerId(), ActionType.Pass)
    session.act(session.activePlayerId(), ActionType.Pass)
    const [first] = session.hydrated().trumpChoices()
    assertExists(first, 'A plain bid allows every suit')
    session.act(forehand, ActionType.NameTrump, { suit: first })
    session.act(forehand, ActionType.Exchange, { cardIds: [] })
    session.act(forehand, ActionType.Stand)
    while (session.state.machineState === MachineState.OpponentsExchanging) {
        session.act(session.activePlayerId(), ActionType.Exchange, { cardIds: [] })
    }
    playOut(session)
}

function chipsInPlay(session: TestSession): number {
    const balances = session.state.players.reduce((sum, player) => sum + player.balance, 0)
    return balances + session.state.pool * PinnarPerBet
}

describe('a game', () => {
    it('lasts nine deals unless another length is chosen', () => {
        expect(startTestGame().state.totalDeals).toBe(9)
        expect(startTestGame({ deals: Deals.Short }).state.totalDeals).toBe(6)
    })

    it('lasts the deals chosen, everyone dealing in turn', () => {
        const session = startTestGame({ deals: Deals.Long })
        expect(session.state.totalDeals).toBe(12)
        const dealers: string[] = []
        while (session.state.machineState !== MachineState.EndOfGame) {
            dealers.push(session.state.dealerId)
            playHand(session)
            expect(chipsInPlay(session)).toBe(0)
        }
        expect(dealers).toHaveLength(12)
        expect(dealers.slice(0, 3)).toEqual(dealers.slice(3, 6))
        expect(new Set(dealers.slice(0, 3)).size).toBe(3)
        expect(session.state.ledger).toHaveLength(12)
    })

    it('shares out the pool at the end, and the highest balance wins', () => {
        const session = startTestGame({ deals: Deals.Short })
        while (session.state.machineState !== MachineState.EndOfGame) {
            playHand(session)
        }
        const shares = session.actions.findLast(isEndHand)?.metadata?.poolShares
        expect(shares).toHaveLength(3)
        expect(session.state.pool).toBe(0)
        expect(chipsInPlay(session)).toBe(0)
        const best = Math.max(...session.state.players.map((player) => player.balance))
        const leaders = session.state.players
            .filter((player) => player.balance === best)
            .map((player) => player.playerId)
        expect(session.state.winningPlayerIds).toEqual(leaders)
    })
})
