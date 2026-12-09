import type { GameProgress, GameProgression } from '@tabletop/common'
import type { MittlereJassProjectedState } from '../model/gameState.js'

export class MittlereJassProgression implements GameProgression<MittlereJassProjectedState> {
    progress(state: MittlereJassProjectedState): GameProgress {
        const hand = state.roundManager.series.length
        const finished = state.roundManager.series.filter((round) => round.end !== undefined).length
        const lastHand = hand >= state.totalDeals
        return {
            fraction: finished / state.totalDeals,
            label: `Hand ${hand} of ${state.totalDeals}`,
            ...(lastHand ? { final: true } : {})
        }
    }
}
