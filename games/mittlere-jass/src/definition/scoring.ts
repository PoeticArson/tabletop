import type { GameScoring } from '@tabletop/common'
import type { MittlereJassProjectedState } from '../model/gameState.js'
import { netScore } from '../model/playerState.js'

export class MittlereJassScoring implements GameScoring<MittlereJassProjectedState> {
    finalScores(state: MittlereJassProjectedState): Record<string, number> {
        return Object.fromEntries(
            state.players.map((player) => [player.playerId, netScore(player)])
        )
    }
}
