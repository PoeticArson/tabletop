import type { GameProgress, GameProgression } from '@tabletop/common'
import type { CosmicEidexProjectedState } from '../model/gameState.js'
import { WinningPoints } from '../model/victoryPoints.js'

export class CosmicEidexProgression implements GameProgression<CosmicEidexProjectedState> {
    progress(state: CosmicEidexProjectedState): GameProgress {
        const best = Math.max(...state.players.map((player) => player.victoryPoints))
        return {
            fraction: Math.min(best / WinningPoints, 1),
            label: `Hand ${state.roundManager.series.length} · leader has ${best} of ${WinningPoints}`,
            ...(best >= WinningPoints ? { final: true } : {})
        }
    }
}
