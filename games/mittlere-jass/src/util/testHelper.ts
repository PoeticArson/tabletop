import {
    ActionSource,
    assertExists,
    GameEngine,
    PlayerStatus,
    type GameAction
} from '@tabletop/common'
import { ActionType } from '../definition/actions.js'
import { Definition } from '../definition/definition.js'
import { MittlereJassInfo, PlayerCount } from '../definition/info.js'
import { MittlereJassRuntime } from '../definition/runtime.js'
import { MachineState } from '../definition/states.js'
import type { MittlereJassProjectedState } from '../model/gameState.js'

export const TestMasterSeed = '0123456789abcdef0123456789abcdef'

export function createGame() {
    return MittlereJassRuntime.initializer.initializeGame(
        {
            id: 'mittlere-jass-test',
            typeId: MittlereJassInfo.id,
            ownerId: 'owner',
            config: {},
            players: Array.from({ length: PlayerCount }, (_, index) => ({
                id: `p${index}`,
                name: `Player ${index}`,
                isHuman: true,
                status: PlayerStatus.Joined
            }))
        },
        Definition
    )
}

export type TestGame = ReturnType<typeof createGame>

export function startTestGame(masterSeed: string = TestMasterSeed) {
    const engine = new GameEngine(MittlereJassRuntime)
    const { initialState, startedGame } = engine.startGame(createGame(), { masterSeed })
    return createTestSession(startedGame, initialState)
}

export function createTestSession(game: TestGame, initialState: MittlereJassProjectedState) {
    const engine = new GameEngine(MittlereJassRuntime)
    let state = initialState
    let actionCount = 0
    const actions: GameAction[] = []

    function act(playerId: string, type: ActionType, payload: Record<string, unknown> = {}) {
        const action: GameAction = {
            id: `test-${actionCount++}`,
            gameId: game.id,
            playerId,
            source: ActionSource.User,
            type,
            ...payload
        }
        const result = engine.executeCanonicalAction({ game, state, action })
        state = result.updatedState
        actions.push(...result.processedActions)
        return result.processedActions
    }

    return {
        game,
        actions,
        get state() {
            return state
        },
        edit(change: (draft: MittlereJassProjectedState) => void) {
            const draft = structuredClone(state)
            change(draft)
            state = draft
        },
        hydrated() {
            return MittlereJassRuntime.hydrator.hydrateState(structuredClone(state))
        },
        validActions(playerId: string) {
            return engine.getValidActionTypesForPlayer(game, state, playerId)
        },
        activePlayerId() {
            const [playerId] = state.activePlayerIds
            assertExists(playerId, `Nobody is active in ${state.machineState}`)
            return playerId
        },
        hand(playerId: string): string[] {
            return state.players.find((player) => player.playerId === playerId)?.hand ?? []
        },
        act
    }
}

export type TestSession = ReturnType<typeof createTestSession>

export function setHands(session: TestSession, hands: Record<string, string[]>) {
    session.edit((state) => {
        for (const player of state.players) {
            const hand = hands[player.playerId]
            assertExists(hand, `No test hand for ${player.playerId}`)
            player.hand = hand
            player.handCount = hand.length
        }
    })
}

export function playFirstLegal(session: TestSession) {
    const playerId = session.activePlayerId()
    const [cardId] = session.hydrated().legalPlays(playerId)
    return session.act(playerId, ActionType.PlayCard, { cardId })
}

// Plays the first legal card each time until the hand is scored.
export function playOutHand(session: TestSession) {
    const deal = session.state.roundManager.series.length
    while (
        session.state.machineState === MachineState.Playing &&
        session.state.roundManager.series.length === deal
    ) {
        playFirstLegal(session)
    }
}

export function playOutGame(session: TestSession) {
    while (session.state.machineState !== MachineState.EndOfGame) {
        playFirstLegal(session)
    }
}
