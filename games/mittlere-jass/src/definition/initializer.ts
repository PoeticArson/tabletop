import {
    assertExists,
    BaseGameInitializer,
    Game,
    type GameInitializer,
    HydratedRoundManager,
    HydratedTurnManager,
    Prng,
    shuffle,
    type StartingPositionAssignment,
    type UninitializedGameState
} from '@tabletop/common'
import {
    HydratedMittlereJassGameState,
    type MittlereJassGameState,
    type MittlereJassProjectedState
} from '../model/gameState.js'
import { newPlayerState } from '../model/playerState.js'
import { MittlereJassColors } from './colors.js'
import { HandsPerGame } from './info.js'
import { MachineState } from './states.js'

export class MittlereJassGameInitializer
    extends BaseGameInitializer<MittlereJassProjectedState, HydratedMittlereJassGameState>
    implements GameInitializer<MittlereJassProjectedState, HydratedMittlereJassGameState>
{
    readonly supportsStartingPositions = true

    // Turn order runs clockwise round the table; the last seat deals first, so the first seat
    // receives the first packet and leads.
    initializeGameState(
        game: Game,
        state: UninitializedGameState,
        assignment?: StartingPositionAssignment
    ): HydratedMittlereJassGameState {
        const prng = new Prng(state.prng)
        assertExists(state.protectedPrng, 'Dealing requires protectedPrng')

        const colors = structuredClone(MittlereJassColors)
        shuffle(colors, prng.random)
        const turnManager = HydratedTurnManager.generate(
            game.players.map((player, index) => ({ playerId: player.id, color: colors[index] })),
            prng.random,
            assignment
        )
        const dealerId = turnManager.turnOrder.at(-1)
        assertExists(dealerId, 'Mittlere Jass needs players')

        const mittlereJassState: MittlereJassGameState = Object.assign(state, {
            players: turnManager.turnOrder.map((playerId) => {
                const index = game.players.findIndex((player) => player.id === playerId)
                return newPlayerState(playerId, colors[index])
            }),
            machineState: MachineState.Playing,
            turnManager,
            roundManager: HydratedRoundManager.generate(),
            totalDeals: HandsPerGame,
            dealerId,
            tricks: []
        })

        const hydrated = new HydratedMittlereJassGameState(mittlereJassState)
        hydrated.dealHand(hydrated.getProtectedPrng().random)
        return hydrated
    }
}
