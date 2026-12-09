import { assert, type GameAction, type Visibility } from '@tabletop/common'
import { isPlayCard } from '../actions/playCard.js'
import { describe, expect, it } from 'vitest'
import { MittlereJassGameStateValidator } from '../model/gameState.js'
import { playFirstLegal, startTestGame, type TestSession } from '../util/testHelper.js'
import { MittlereJassRuntime } from './runtime.js'

function perspectives(session: TestSession): Visibility.Perspective[] {
    return [
        { kind: 'spectator' },
        ...session.state.turnManager.turnOrder.map(
            (playerId) => ({ kind: 'player', playerId }) as const
        )
    ]
}

function project(session: TestSession, perspective: Visibility.Perspective) {
    const state = session.state
    assert(MittlereJassGameStateValidator.Check(state), 'The test game is canonical')
    return MittlereJassRuntime.visibility.state.project(state, perspective, {
        config: session.game.config
    })
}

function playRecord(action: GameAction) {
    return isPlayCard(action)
        ? { type: action.type, cardId: action.cardId, metadata: action.metadata }
        : {}
}

describe('what each Perspective sees', () => {
    it('shows each player only their own hand, and everyone the cards played', () => {
        const session = startTestGame()
        playFirstLegal(session)
        for (const perspective of perspectives(session)) {
            const view = project(session, perspective)
            for (const player of view.players) {
                const own =
                    perspective.kind === 'player' && perspective.playerId === player.playerId
                expect(Object.hasOwn(player, 'hand')).toBe(own)
                expect(player.handCount).toBe(session.hand(player.playerId).length)
            }
            expect(view.trick).toEqual(session.state.trick)
            expect(view).not.toHaveProperty('masterSeed')
            expect(() => MittlereJassRuntime.hydrator.hydrateState(view)).not.toThrow()
        }
    })

    it('shows everyone each card played', () => {
        const session = startTestGame()
        const played = playFirstLegal(session)
        for (const perspective of perspectives(session)) {
            const projected = played.map((action) =>
                MittlereJassRuntime.visibility.actions.project(action, perspective, {
                    config: session.game.config
                })
            )
            expect(projected.map(playRecord)).toEqual(played.map(playRecord))
        }
    })
})
