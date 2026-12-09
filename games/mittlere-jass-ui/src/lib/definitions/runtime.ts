import type {
    GameUIRuntime,
    PlayerColorPalette
} from '@tabletop/frontend-components/definition/gameUiDefinition'
import { Color } from '@tabletop/common'
import { DefaultColorizer } from '@tabletop/frontend-components'
import { mountDynamicComponent } from '@tabletop/frontend-components/utils/dynamicComponent'
import { MittlereJassRuntime } from '@tabletop/mittlere-jass'
import type {
    HydratedMittlereJassGameState,
    MittlereJassProjectedState
} from '@tabletop/mittlere-jass'
import GameTable from '../components/GameTable.svelte'
import { MittlereJassGameSession } from '$lib/model/session.svelte.js'
import '../../app.css'

const mittlereJassPlayerColorPalette: PlayerColorPalette = {
    [Color.Red]: { fill: '#b8322a', text: '#ffffff', contrast: '#ffffff' },
    [Color.Blue]: { fill: '#2c5f9e', text: '#ffffff', contrast: '#ffffff' },
    [Color.Green]: { fill: '#c9a227', text: '#000000', contrast: '#000000' }
}

export const MittlereJassUiRuntime: GameUIRuntime<
    MittlereJassProjectedState,
    HydratedMittlereJassGameState
> = {
    ...MittlereJassRuntime,
    gameUI: {
        component: GameTable,
        load: async () => GameTable,
        mount: mountDynamicComponent
    },
    sessionClass: MittlereJassGameSession,
    colorizer: new DefaultColorizer(),
    playerColorPalette: mittlereJassPlayerColorPalette
}
