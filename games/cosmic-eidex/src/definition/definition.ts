import { defineGame } from '@tabletop/common'
import type { HydratedCosmicEidexGameState, CosmicEidexProjectedState } from '../model/gameState.js'
import { CosmicEidexInfo } from './info.js'
import { CosmicEidexRuntime } from './runtime.js'

export const Definition = defineGame<CosmicEidexProjectedState, HydratedCosmicEidexGameState>({
    info: CosmicEidexInfo,
    runtime: CosmicEidexRuntime
})
