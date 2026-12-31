import { assert, GameResult } from '@tabletop/common'
import { describe, expect, it } from 'vitest'
import { isDealHand } from '../actions/dealHand.js'
import { isEndHand } from '../actions/endHand.js'
import { HandPoints, Pack, Suit } from '../components/cards.js'
import { CosmicEidexGameStateValidator } from '../model/gameState.js'
import { FinishLine, HandVerdict, WinningPoints } from '../model/victoryPoints.js'
import {
    buryAll,
    playOutGame,
    playOutHand,
    playSetHand,
    startTestGame,
    step
} from '../util/testHelper.js'
import { ActionType } from './actions.js'
import { MachineState } from './states.js'

describe('the deal', () => {
    it('gives everyone 12 cards and turns the dealer’s last', () => {
        const { state } = startTestGame()
        const hands = state.players.map((player) => player.hand ?? [])
        expect(hands.map((hand) => hand.length)).toEqual([12, 12, 12])
        expect(new Set(hands.flat()).size).toBe(Pack.cards.length)
        expect(state.dealerId).toBe(state.turnManager.turnOrder.at(-1))
        const dealer = state.players.find((player) => player.playerId === state.dealerId)
        expect(dealer?.hand?.at(-1)).toBe(state.turnedCard)
    })

    it('passes to the left after a hand', () => {
        const session = startTestGame()
        const [first, second] = session.state.turnManager.turnOrder
        playOutHand(session)
        expect(session.actions.find(isDealHand)?.metadata).toEqual({
            dealerId: first,
            hand: 2,
            turnedCard: session.state.turnedCard
        })
        buryAll(session)
        expect(session.activePlayerId()).toBe(second)
    })
})

describe('burying', () => {
    it('asks everyone at once, in any order, before the dealer’s left leads', () => {
        const session = startTestGame()
        const [first, second, third] = session.state.turnManager.turnOrder
        expect(session.state.activePlayerIds.toSorted()).toEqual([first, second, third].toSorted())
        for (const playerId of [third, first, second]) {
            expect(session.state.machineState).toBe(MachineState.Burying)
            expect(session.validActions(playerId)).toEqual([ActionType.BuryCard])
            const [cardId] = session.hand(playerId)
            session.bury(playerId, cardId ?? '')
            expect(session.hand(playerId)).toHaveLength(11)
        }
        expect(session.state.machineState).toBe(MachineState.Playing)
        expect(session.state.activePlayerIds).toEqual([first])
    })

    it('refuses a second card, and a card from another hand', () => {
        const session = startTestGame()
        const [first, second] = session.state.turnManager.turnOrder
        expect(() => session.bury(first, session.hand(second)[0] ?? '')).toThrow()
        step(session)
        expect(() => session.bury(first, session.hand(first)[0] ?? '')).toThrow()
    })
})

describe('a hand', () => {
    it('is eleven tricks worth 157 points, buried cards included', () => {
        const session = startTestGame()
        const { turnedCard } = session.state
        playOutHand(session)
        const result = session.actions.find(isEndHand)?.metadata
        assert(result, 'The hand was scored')
        const { players } = result
        expect(result.turnedCard).toBe(turnedCard)
        expect(players.reduce((sum, player) => sum + player.tricks, 0)).toBe(11)
        expect(players.reduce((sum, player) => sum + player.points, 0)).toBe(HandPoints)
        expect(players.filter((player) => player.lastTrick)).toHaveLength(1)
        const seen = players.flatMap((player) => [player.buried, ...player.won])
        expect(new Set(seen).size).toBe(Pack.cards.length)
    })

    it('counts a buried card for its owner and 5 for the last trick', () => {
        const session = startTestGame()
        const [first, second, third] = playSetHand(session, {
            turnedCard: 'stars-7',
            seats: [
                { buried: 'hearts-10', plays: ['ravens-A', 'hearts-6'] },
                { buried: 'lizards-9', plays: ['ravens-10', 'hearts-A'] },
                { buried: 'stars-9', plays: ['ravens-6', 'hearts-7'] }
            ]
        })
        const result = session.actions.find(isEndHand)?.metadata
        expect(result?.players.map(({ playerId, points }) => [playerId, points])).toEqual([
            [first, 10 + 11 + 10],
            [second, 11 + 5],
            [third, 14]
        ])
        expect(result?.verdict).toBe(HandVerdict.HighAndLow)
        const points = Object.fromEntries(
            session.state.players.map((player) => [player.playerId, player.victoryPoints])
        )
        expect(points).toEqual({ [first ?? '']: 1, [second ?? '']: 0, [third ?? '']: 1 })
    })

    it('gives both points to a player who wins every trick, however few they score', () => {
        const session = startTestGame()
        const [first] = playSetHand(session, {
            turnedCard: 'stars-7',
            seats: [
                { buried: 'hearts-6', plays: ['ravens-9', 'lizards-9'] },
                { buried: 'stars-J', plays: ['ravens-7', 'lizards-7'] },
                { buried: 'stars-9', plays: ['ravens-6', 'lizards-6'] }
            ]
        })
        const result = session.actions.find(isEndHand)?.metadata
        expect(result?.verdict).toBe(HandVerdict.Match)
        expect(result?.players[0]).toMatchObject({ playerId: first, tricks: 2, after: 2 })
    })

    it('is dealt again by the same dealer when the finish line cannot separate two players', () => {
        const session = startTestGame()
        const { dealerId } = session.state
        // The first seat goes bust. The second takes the last trick, 5 and a Jack's 2, and buried a
        // King; the third buried an Ace, so both have 11.
        const [first, second, third] = playSetHand(session, {
            turnedCard: 'stars-7',
            victoryPoints: [2, 6, 6],
            seats: [
                {
                    buried: 'stars-J',
                    plays: ['stars-9', 'stars-A', 'ravens-A', 'hearts-K', 'lizards-A', 'hearts-J']
                },
                {
                    buried: 'lizards-K',
                    plays: [
                        'stars-10',
                        'stars-8',
                        'ravens-10',
                        'hearts-10',
                        'lizards-10',
                        'stars-6'
                    ]
                },
                {
                    buried: 'hearts-A',
                    plays: ['stars-K', 'stars-7', 'ravens-6', 'hearts-6', 'lizards-6', 'hearts-7']
                }
            ]
        })
        const result = session.actions.find(isEndHand)?.metadata
        expect(result).toMatchObject({
            verdict: HandVerdict.Bust,
            finishLine: FinishLine.PlayAgain
        })
        expect(
            result?.players.map(({ playerId, points, after }) => [playerId, points, after])
        ).toEqual([
            [first, 115, 2],
            [second, 11, 6],
            [third, 11, 6]
        ])
        expect(session.state.dealerId).toBe(dealerId)
        expect(session.state.roundManager.series).toHaveLength(2)
        expect(session.state.machineState).toBe(MachineState.Burying)
    })
})

describe('a game', () => {
    it('ends with one winner at seven points or more', () => {
        const session = startTestGame()
        playOutGame(session)
        const { state } = session
        assert(CosmicEidexGameStateValidator.Check(state), 'The finished game is canonical')
        expect(state.result).toBe(GameResult.Win)
        const winners = state.players.filter((player) => player.victoryPoints >= WinningPoints)
        expect(winners.map((player) => player.playerId)).toEqual(state.winningPlayerIds)
        expect(winners).toHaveLength(1)
        expect(state.activePlayerIds).toEqual([])
    })

    it('makes the turned card’s suit trumps for its hand', () => {
        const session = startTestGame()
        session.edit((state) => {
            state.turnedCard = 'ravens-K'
        })
        expect(session.hydrated().mode()).toBe(Suit.Ravens)
    })
})
