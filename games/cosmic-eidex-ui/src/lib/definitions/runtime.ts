import type {
    GameUIRuntime,
    PlayerColorPalette
} from '@tabletop/frontend-components/definition/gameUiDefinition'
import { Color } from '@tabletop/common'
import { DefaultColorizer } from '@tabletop/frontend-components'
import { mountDynamicComponent } from '@tabletop/frontend-components/utils/dynamicComponent'
import { CosmicEidexRuntime } from '@tabletop/cosmic-eidex'
import type {
    HydratedCosmicEidexGameState,
    CosmicEidexProjectedState
} from '@tabletop/cosmic-eidex'
import GameTable from '../components/GameTable.svelte'
import { CosmicEidexGameSession } from '$lib/model/session.svelte.js'
import '../../app.css'

const cosmicEidexPlayerColorPalette: PlayerColorPalette = {
    [Color.Red]: { fill: '#b8322a', text: '#ffffff', contrast: '#ffffff' },
    [Color.Blue]: { fill: '#3a78c2', text: '#ffffff', contrast: '#ffffff' },
    [Color.Green]: { fill: '#3d8a4b', text: '#ffffff', contrast: '#ffffff' }
}

export const CosmicEidexUiRuntime: GameUIRuntime<
    CosmicEidexProjectedState,
    HydratedCosmicEidexGameState
> = {
    ...CosmicEidexRuntime,
    gameUI: {
        component: GameTable,
        load: async () => GameTable,
        mount: mountDynamicComponent
    },
    sessionClass: CosmicEidexGameSession,
    colorizer: new DefaultColorizer(),
    playerColorPalette: cosmicEidexPlayerColorPalette
}
