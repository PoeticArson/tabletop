import { assert, type GameAction, type Visibility } from '@tabletop/common'
import { describe, expect, it } from 'vitest'
import { isBuryCard } from '../actions/buryCard.js'
import { isEndHand } from '../actions/endHand.js'
import { isPlayCard } from '../actions/playCard.js'
import { CosmicEidexGameStateValidator } from '../model/gameState.js'
import { buryAll, playOutHand, startTestGame, step, type TestSession } from '../util/testHelper.js'
import { CosmicEidexRuntime } from './runtime.js'

function perspectives(session: TestSession): Visibility.Perspective[] {
    return [
        { kind: 'spectator' },
        ...session.state.turnManager.turnOrder.map(
            (playerId) => ({ kind: 'player', playerId }) as const
        )
    ]
}

function isSeat(perspective: Visibility.Perspective, playerId: string | undefined): boolean {
    return perspective.kind === 'player' && perspective.playerId === playerId
}

function projectState(session: TestSession, perspective: Visibility.Perspective) {
    const { state } = session
    assert(CosmicEidexGameStateValidator.Check(state), 'The test game is canonical')
    return CosmicEidexRuntime.visibility.state.project(state, perspective, {
        config: session.game.config
    })
}

function projectAction(
    session: TestSession,
    action: GameAction,
    perspective: Visibility.Perspective
) {
    return CosmicEidexRuntime.visibility.actions.project(action, perspective, {
        config: session.game.config
    })
}

describe('what each Perspective sees', () => {
    it('shows each player only their own hand and buried card, with public counts', () => {
        const session = startTestGame()
        step(session)
        const [buried] = session.state.players.filter((player) => player.buriedCount === 1)
        assert(buried, 'One player has buried a card')
        for (const perspective of perspectives(session)) {
            const view = projectState(session, perspective)
            for (const player of view.players) {
                const own = isSeat(perspective, player.playerId)
                expect(Object.hasOwn(player, 'hand')).toBe(own)
                expect(Object.hasOwn(player, 'buried')).toBe(own)
                expect(player.buriedCount).toBe(player.playerId === buried.playerId ? 1 : 0)
                expect(player.handCount).toBe(session.hand(player.playerId).length)
            }
            expect(view.turnedCard).toBe(session.state.turnedCard)
            expect(view).not.toHaveProperty('masterSeed')
            expect(() => CosmicEidexRuntime.hydrator.hydrateState(view)).not.toThrow()
        }
    })

    it('keeps the buried card out of the record everyone else receives', () => {
        const session = startTestGame()
        const [buried] = step(session)
        assert(buried && isBuryCard(buried), 'A card was buried')
        for (const perspective of perspectives(session)) {
            const record = projectAction(session, buried, perspective)
            const own = isSeat(perspective, buried.playerId)
            expect(JSON.stringify(record).includes(buried.cardId)).toBe(own)
        }
    })

    it('shows everyone the cards played, and the buried cards once the hand is over', () => {
        const session = startTestGame()
        buryAll(session)
        const [played] = step(session)
        playOutHand(session)
        const ended = session.actions.find(isEndHand)
        assert(isPlayCard(played) && ended, 'The hand was played')
        for (const perspective of perspectives(session)) {
            expect(projectAction(session, played, perspective)).toMatchObject({
                cardId: played.cardId
            })
            expect(projectAction(session, ended, perspective)).toMatchObject({
                metadata: ended.metadata
            })
        }
    })
})
