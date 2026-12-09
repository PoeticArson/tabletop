import { defineGame } from '@tabletop/common'
import type {
    HydratedMittlereJassGameState,
    MittlereJassProjectedState
} from '../model/gameState.js'
import { MittlereJassInfo } from './info.js'
import { MittlereJassRuntime } from './runtime.js'

export const Definition = defineGame<MittlereJassProjectedState, HydratedMittlereJassGameState>({
    info: MittlereJassInfo,
    runtime: MittlereJassRuntime
})
