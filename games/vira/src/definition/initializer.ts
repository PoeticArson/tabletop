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
import { newAuction } from '../model/auction.js'
import {
    HydratedViraGameState,
    type ViraGameState,
    type ViraProjectedState
} from '../model/gameState.js'
import { newPlayerState } from '../model/playerState.js'
import { ViraColors } from './colors.js'
import { dealsFor } from './config.js'
import { MachineState } from './states.js'

export class ViraGameInitializer
    extends BaseGameInitializer<ViraProjectedState, HydratedViraGameState>
    implements GameInitializer<ViraProjectedState, HydratedViraGameState>
{
    readonly supportsStartingPositions = true

    // Turn order runs clockwise round the table; the last seat deals first, so the first seat is
    // Forehand.
    initializeGameState(
        game: Game,
        state: UninitializedGameState,
        assignment?: StartingPositionAssignment
    ): HydratedViraGameState {
        const prng = new Prng(state.prng)
        assertExists(state.protectedPrng, 'Dealing requires protectedPrng')

        const colors = structuredClone(ViraColors)
        shuffle(colors, prng.random)
        const turnManager = HydratedTurnManager.generate(
            game.players.map((player, index) => ({ playerId: player.id, color: colors[index] })),
            prng.random,
            assignment
        )
        const dealerId = turnManager.turnOrder.at(-1)
        assertExists(dealerId, 'Vira needs players')

        const viraState: ViraGameState = Object.assign(state, {
            players: turnManager.turnOrder.map((playerId) => {
                const index = game.players.findIndex((player) => player.id === playerId)
                return newPlayerState(playerId, colors[index])
            }),
            machineState: MachineState.Bidding,
            turnManager,
            roundManager: HydratedRoundManager.generate(),
            totalDeals: dealsFor(game.config),
            dealerId,
            preferenceCard: 'clubs-A',
            stock: [],
            stockCount: 0,
            pool: 0,
            auction: newAuction(dealerId),
            declarerExchanges: 0,
            exchangedIds: [],
            consultingIds: [],
            surrendered: false,
            tricks: [],
            ledger: []
        })

        // Pagat: each player puts one bet into the pool at the start.
        const hydrated = new HydratedViraGameState(viraState)
        hydrated.ante()
        hydrated.dealHand(hydrated.getProtectedPrng().random)
        return hydrated
    }
}
