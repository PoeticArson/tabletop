import { assert, GameEngine, validateGameResult } from '@tabletop/common'
import { describe, expect, it } from 'vitest'
import { CosmicEidexGameStateValidator } from '../model/gameState.js'
import {
    buryAll,
    createGame,
    createTestSession,
    playOutGame,
    TestMasterSeed
} from '../util/testHelper.js'
import { CosmicEidexRuntime } from './runtime.js'

const engine = new GameEngine(CosmicEidexRuntime)
const PlayerIds = createGame().players.map((player) => player.id)

function rotations(playerIds: string[]): string[][] {
    return playerIds.map((_, offset) => [...playerIds.slice(offset), ...playerIds.slice(0, offset)])
}

const Orders = [...rotations(PlayerIds), ...rotations(PlayerIds.toReversed())]

function startAssigned(playerIds: string[]) {
    const { initialState, startedGame } = engine.startGame(createGame(), {
        masterSeed: TestMasterSeed,
        startingPositions: { playerIds }
    })
    return { startedGame, session: createTestSession(startedGame, initialState) }
}

describe('assigned seats', () => {
    it('makes seat one the first to lead and the last seat the dealer', () => {
        for (const order of Orders) {
            const { startedGame, session } = startAssigned(order)
            expect(startedGame.protectedInformation).toBe(true)
            expect(session.state.turnManager.turnOrder).toEqual(order)
            expect(session.state.dealerId).toBe(order[2])
            buryAll(session)
            expect(session.activePlayerId()).toBe(order[0])
        }
    })

    it('deals each seat what it is dealt in the ordinary seeded game', () => {
        const ordinary = engine.startGame(createGame(), { masterSeed: TestMasterSeed }).initialState
        for (const order of Orders) {
            const { state } = startAssigned(order).session
            assert(CosmicEidexGameStateValidator.Check(state), 'Setup must be canonical')
            expect(state.players.map((player) => player.hand)).toEqual(
                ordinary.players.map((player) => player.hand)
            )
            expect(state.turnedCard).toBe(ordinary.turnedCard)
        }
    })
})

describe('a finished game', () => {
    it('records a result the host accepts, and scores that everyone can read', () => {
        const { startedGame, session } = startAssigned(PlayerIds.toReversed())
        playOutGame(session)
        const finished = session.state
        assert(CosmicEidexGameStateValidator.Check(finished), 'Finished state must be canonical')
        expect(() => validateGameResult(finished)).not.toThrow()
        const scores = CosmicEidexRuntime.scoring.finalScores(finished)
        const best = Math.max(...Object.values(scores))
        expect(finished.winningPlayerIds.map((playerId) => scores[playerId])).toEqual([best])
        const spectatorView = CosmicEidexRuntime.visibility.state.project(
            finished,
            { kind: 'spectator' },
            { config: startedGame.config }
        )
        expect(CosmicEidexRuntime.scoring.finalScores(spectatorView)).toEqual(scores)
        expect(CosmicEidexRuntime.progression.progress(finished)).toMatchObject({
            fraction: 1,
            final: true
        })
    })
})
