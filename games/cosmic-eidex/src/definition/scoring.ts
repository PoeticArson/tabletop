import type { GameScoring } from '@tabletop/common'
import type { CosmicEidexProjectedState } from '../model/gameState.js'

export class CosmicEidexScoring implements GameScoring<CosmicEidexProjectedState> {
    finalScores(state: CosmicEidexProjectedState): Record<string, number> {
        return Object.fromEntries(
            state.players.map((player) => [player.playerId, player.victoryPoints])
        )
    }
}
