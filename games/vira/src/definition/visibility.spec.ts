import { assert, type Visibility } from '@tabletop/common'
import { describe, expect, it } from 'vitest'
import { isExchange } from '../actions/exchange.js'
import { Suit } from '../components/cards.js'
import { BidColour, Contract } from '../components/contracts.js'
import { ViraGameStateValidator, type ViraProjectedState } from '../model/gameState.js'
import {
    cards,
    forehandDeclares,
    seats,
    startTestGame,
    suitedDeal,
    type TestSession
} from '../util/testHelper.js'
import { ActionType } from './actions.js'
import { ViraRuntime } from './runtime.js'

function perspectives(state: ViraProjectedState): Visibility.Perspective[] {
    return [
        { kind: 'spectator' },
        ...state.turnManager.turnOrder.map((playerId) => ({ kind: 'player', playerId }) as const)
    ]
}

function project(session: TestSession, perspective: Visibility.Perspective) {
    const state = session.state
    assert(ViraGameStateValidator.Check(state), 'The test game is canonical')
    return ViraRuntime.visibility.state.project(state, perspective, {
        config: session.game.config
    })
}

function viewer(perspective: Visibility.Perspective): string | undefined {
    return perspective.kind === 'player' ? perspective.playerId : undefined
}

describe('what each Perspective sees', () => {
    it('shows each player only their own hand, and nobody the stock', () => {
        const session = startTestGame()
        for (const perspective of perspectives(session.state)) {
            const view = project(session, perspective)
            for (const player of view.players) {
                expect(player.hand !== undefined).toBe(viewer(perspective) === player.playerId)
                expect(player.handCount).toBe(13)
            }
            expect(view.stock).toBeUndefined()
            expect(view.stockCount).toBe(13)
            expect(() => ViraRuntime.hydrator.hydrateState(view)).not.toThrow()
        }
    })

    it('shows an exchange’s discards and draws only to the player exchanging', () => {
        const session = startTestGame()
        suitedDeal(session)
        const [forehand = ''] = seats(session)
        forehandDeclares(session, { contract: Contract.Begar, colour: BidColour.Plain })
        session.act(forehand, ActionType.NameTrump, { suit: Suit.Hearts })
        const [action] = session.act(forehand, ActionType.Exchange, {
            cardIds: cards(Suit.Hearts, '2', '3')
        })
        assert(isExchange(action), 'The declarer exchanged')
        for (const perspective of perspectives(session.state)) {
            const own = viewer(perspective) === forehand
            const seen = ViraRuntime.visibility.actions.project(action, perspective, {
                config: session.game.config
            })
            expect('cardIds' in seen && seen.cardIds !== undefined).toBe(own)
            const metadata = 'metadata' in seen ? seen.metadata : undefined
            expect(metadata).toMatchObject({ count: 2 })
            expect(typeof metadata === 'object' && metadata !== null && 'drawn' in metadata).toBe(
                own
            )
            const declarer = project(session, perspective).players.find(
                (player) => player.playerId === forehand
            )
            expect(declarer?.discards !== undefined).toBe(own)
            expect(declarer?.discardCount).toBe(2)
        }
    })

    it('shows everyone an ouverte declarer’s hand', () => {
        const session = startTestGame()
        const [forehand = ''] = seats(session)
        forehandDeclares(session, { contract: Contract.SoloGrandeMisarOuverteRoyale })
        for (const perspective of perspectives(session.state)) {
            const view = project(session, perspective)
            const declarer = view.players.find((player) => player.playerId === forehand)
            expect(declarer?.hand).toEqual(session.hand(forehand))
        }
    })

    it('shows consulting opponents each other’s hands, but not the declarer', () => {
        const session = startTestGame()
        const [forehand = '', middle = '', dealer = ''] = seats(session)
        forehandDeclares(session, { contract: Contract.SoloGrandeMisarOuverteRoyale })
        const seenBy = (playerId: string) =>
            project(session, { kind: 'player', playerId })
                .players.filter((player) => player.hand !== undefined)
                .map((player) => player.playerId)
        expect(seenBy(middle).sort()).toEqual([forehand, middle, dealer].sort())
        expect(seenBy(forehand)).toEqual([forehand])
        expect(
            project(session, { kind: 'spectator' })
                .players.filter((player) => player.hand !== undefined)
                .map((player) => player.playerId)
        ).toEqual([forehand])
    })

    it('keeps the stock hidden from a solo declarer', () => {
        const session = startTestGame()
        const [forehand = ''] = seats(session)
        forehandDeclares(session, { contract: Contract.Solo6, colour: BidColour.Plain })
        expect(project(session, { kind: 'player', playerId: forehand }).stock).toBeUndefined()
    })
})
