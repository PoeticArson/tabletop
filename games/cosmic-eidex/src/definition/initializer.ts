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
import { Pack } from '../components/cards.js'
import { Characters } from '../components/characters.js'
import {
    HydratedCosmicEidexGameState,
    type CosmicEidexGameState,
    type CosmicEidexProjectedState
} from '../model/gameState.js'
import { newPlayerState } from '../model/playerState.js'
import { CosmicEidexColors } from './colors.js'
import { playsWithCharacters } from './config.js'
import { MachineState } from './states.js'

export class CosmicEidexGameInitializer
    extends BaseGameInitializer<CosmicEidexProjectedState, HydratedCosmicEidexGameState>
    implements GameInitializer<CosmicEidexProjectedState, HydratedCosmicEidexGameState>
{
    readonly supportsStartingPositions = true

    // Turn order runs clockwise round the table; the last seat deals first, so the first seat leads
    // the first trick.
    initializeGameState(
        game: Game,
        state: UninitializedGameState,
        assignment?: StartingPositionAssignment
    ): HydratedCosmicEidexGameState {
        const prng = new Prng(state.prng)
        assertExists(state.protectedPrng, 'Dealing requires protectedPrng')

        const colors = structuredClone(CosmicEidexColors)
        shuffle(colors, prng.random)
        const turnManager = HydratedTurnManager.generate(
            game.players.map((player, index) => ({ playerId: player.id, color: colors[index] })),
            prng.random,
            assignment
        )
        const dealerId = turnManager.turnOrder.at(-1)
        assertExists(dealerId, 'Cosmic Eidex needs players')

        const protectedPrng = new Prng(state.protectedPrng)
        const drawn = playsWithCharacters(game.config) ? [...Characters] : []
        shuffle(drawn, protectedPrng.random)
        const cosmicEidexState: CosmicEidexGameState = Object.assign(state, {
            players: turnManager.turnOrder.map((playerId, seat) => {
                const index = game.players.findIndex((player) => player.id === playerId)
                return newPlayerState(playerId, colors[index], drawn[seat])
            }),
            machineState: MachineState.Burying,
            turnManager,
            roundManager: HydratedRoundManager.generate(),
            dealerId,
            turnedCard: Pack.cards[0].id,
            tricks: []
        })

        const hydrated = new HydratedCosmicEidexGameState(cosmicEidexState)
        hydrated.dealHand(hydrated.getProtectedPrng().random)
        hydrated.machineState = hydrated.phase()
        hydrated.activePlayerIds = hydrated.playersToAct()
        return hydrated
    }
}
