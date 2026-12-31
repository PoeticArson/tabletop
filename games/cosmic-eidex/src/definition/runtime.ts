import { DefaultStateLogger, type GameRuntime, Visibility } from '@tabletop/common'
import {
    CosmicEidexGameState,
    CosmicEidexGameStateValidator,
    type HydratedCosmicEidexGameState,
    type CosmicEidexProjectedState
} from '../model/gameState.js'
import { CosmicEidexActionSchemas } from './actionSchemas.js'
import { CosmicEidexApiActions } from './apiActions.js'
import { CosmicEidexColors } from './colors.js'
import { CosmicEidexHydrator } from './hydrator.js'
import { CosmicEidexGameInitializer } from './initializer.js'
import { CosmicEidexProgression } from './progression.js'
import { CosmicEidexScoring } from './scoring.js'
import { CosmicEidexStateHandlers } from './stateHandlers.js'

export const CosmicEidexRuntime = {
    randomnessVersion: 1,
    initializer: new CosmicEidexGameInitializer(),
    canonicalStateValidator: CosmicEidexGameStateValidator,
    hydrator: new CosmicEidexHydrator(),
    stateHandlers: CosmicEidexStateHandlers,
    apiActions: CosmicEidexApiActions,
    playerColors: CosmicEidexColors,
    stateLogger: new DefaultStateLogger(),
    scoring: new CosmicEidexScoring(),
    progression: new CosmicEidexProgression(),
    visibility: {
        state: Visibility.createProjector(CosmicEidexGameState),
        actions: Visibility.createActionProjector(CosmicEidexActionSchemas)
    }
} satisfies GameRuntime<CosmicEidexProjectedState, HydratedCosmicEidexGameState>
