import { assert, GameResult } from '@tabletop/common'
import { describe, expect, it } from 'vitest'
import { isDealHand } from '../actions/dealHand.js'
import { isEndHand } from '../actions/endHand.js'
import { isPlayCard } from '../actions/playCard.js'
import { Deck, HandPoints, LastTrickPoints, pointsOf, Suit } from '../components/cards.js'
import { MittlereJassGameStateValidator } from '../model/gameState.js'
import { netScore } from '../model/playerState.js'
import {
    playFirstLegal,
    playOutGame,
    playOutHand,
    setHands,
    startTestGame
} from '../util/testHelper.js'
import { ActionType } from './actions.js'
import { MachineState } from './states.js'

describe('the deal', () => {
    it('gives each player 12 cards, and the dealer’s left leads', () => {
        const session = startTestGame()
        const state = session.state
        const [first, second, dealer] = state.turnManager.turnOrder
        expect(state.dealerId).toBe(dealer)
        expect(state.machineState).toBe(MachineState.Playing)
        expect(session.activePlayerId()).toBe(first)
        const hands = state.players.map((player) => player.hand ?? [])
        expect(hands.map((hand) => hand.length)).toEqual([12, 12, 12])
        expect(new Set(hands.flat()).size).toBe(Deck.length)
        session.act(first, ActionType.PlayCard, { cardId: session.hand(first)[0] })
        expect(session.activePlayerId()).toBe(second)
    })

    it('passes to the dealer’s left for the next hand', () => {
        const session = startTestGame()
        const [first, second] = session.state.turnManager.turnOrder
        playOutHand(session)
        const deal = session.actions.find(isDealHand)
        expect(deal?.metadata).toEqual({ dealerId: first, deal: 2 })
        expect(session.activePlayerId()).toBe(second)
    })
})

describe('trump', () => {
    it('is set by the first player who cannot follow, whose card then wins', () => {
        const session = startTestGame()
        const [p0, p1, p2] = session.state.turnManager.turnOrder
        setHands(session, {
            [p0]: ['acorns-6', 'acorns-7'],
            [p1]: ['roses-6', 'roses-7'],
            [p2]: ['acorns-A', 'bells-A']
        })
        session.act(p0, ActionType.PlayCard, { cardId: 'acorns-6' })
        session.act(p1, ActionType.PlayCard, { cardId: 'roses-6' })
        expect(session.state.trump).toBe(Suit.Roses)
        const [played] = session.act(p2, ActionType.PlayCard, { cardId: 'acorns-A' })
        assert(isPlayCard(played), 'A card was played')
        expect(played.metadata).toEqual({ trickWinnerId: p1 })
        expect(session.actions.filter(isPlayCard)[1]?.metadata).toEqual({ trumpSet: Suit.Roses })
        expect(session.activePlayerId()).toBe(p1)
    })
})

describe('a whole hand', () => {
    it('scores 157 points among the players and awards sticks and potatoes', () => {
        const session = startTestGame()
        playOutHand(session)
        const ended = session.actions.find(isEndHand)
        assert(ended?.metadata, 'The hand was scored')
        const points = ended.metadata.players.reduce((sum, player) => sum + player.points, 0)
        expect(points).toBe(HandPoints)
        for (const player of session.state.players) {
            const result = ended.metadata.players.find(
                (entry) => entry.playerId === player.playerId
            )
            expect([player.sticks, player.potatoes]).toEqual([result?.sticks, result?.potatoes])
        }
        expect(session.state.roundManager.series).toHaveLength(2)
    })

    it('lists each player’s point cards and who took the last trick', () => {
        const session = startTestGame()
        playOutHand(session)
        const ended = session.actions.find(isEndHand)
        assert(ended?.metadata, 'The hand was scored')
        const { trump, players } = ended.metadata
        expect(players.filter((player) => player.lastTrick)).toHaveLength(1)
        for (const player of players) {
            const bonus = player.lastTrick ? LastTrickPoints : 0
            expect(pointsOf(player.pointCards, trump) + bonus).toBe(player.points)
        }
    })

    it('rejects a card that may not be played', () => {
        const session = startTestGame()
        const playerId = session.activePlayerId()
        playFirstLegal(session)
        const next = session.activePlayerId()
        const legal = session.hydrated().legalPlays(next)
        const illegal = session.hand(next).find((cardId) => !legal.includes(cardId))
        if (illegal !== undefined) {
            expect(() => session.act(next, ActionType.PlayCard, { cardId: illegal })).toThrow()
        }
        expect(() =>
            session.act(playerId, ActionType.PlayCard, { cardId: session.hand(playerId)[0] })
        ).toThrow()
    })
})

describe('a whole game', () => {
    it('ends after 12 hands with the highest score winning, or a draw', () => {
        const session = startTestGame()
        playOutGame(session)
        const state = session.state
        assert(MittlereJassGameStateValidator.Check(state), 'The finished game is canonical')
        expect(state.roundManager.series).toHaveLength(12)
        const scores = state.players.map(netScore)
        const best = Math.max(...scores)
        const leaders = state.players.filter((player) => netScore(player) === best)
        expect(state.winningPlayerIds).toEqual(leaders.map((player) => player.playerId))
        expect(state.result).toBe(leaders.length === 1 ? GameResult.Win : GameResult.Draw)
    })
})
