import { DefaultStateLogger, type GameRuntime, Visibility } from '@tabletop/common'
import {
    MittlereJassGameState,
    MittlereJassGameStateValidator,
    type HydratedMittlereJassGameState,
    type MittlereJassProjectedState
} from '../model/gameState.js'
import { MittlereJassActionSchemas } from './actionSchemas.js'
import { MittlereJassApiActions } from './apiActions.js'
import { MittlereJassColors } from './colors.js'
import { MittlereJassHydrator } from './hydrator.js'
import { MittlereJassGameInitializer } from './initializer.js'
import { MittlereJassProgression } from './progression.js'
import { MittlereJassScoring } from './scoring.js'
import { MittlereJassStateHandlers } from './stateHandlers.js'

export const MittlereJassRuntime = {
    randomnessVersion: 1,
    initializer: new MittlereJassGameInitializer(),
    canonicalStateValidator: MittlereJassGameStateValidator,
    hydrator: new MittlereJassHydrator(),
    stateHandlers: MittlereJassStateHandlers,
    apiActions: MittlereJassApiActions,
    playerColors: MittlereJassColors,
    stateLogger: new DefaultStateLogger(),
    scoring: new MittlereJassScoring(),
    progression: new MittlereJassProgression(),
    visibility: {
        state: Visibility.createProjector(MittlereJassGameState),
        actions: Visibility.createActionProjector(MittlereJassActionSchemas)
    }
} satisfies GameRuntime<MittlereJassProjectedState, HydratedMittlereJassGameState>
