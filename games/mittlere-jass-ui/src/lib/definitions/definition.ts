import {
    gameClientCapabilities,
    type GameUiDefinition
} from '@tabletop/frontend-components/definition/gameUiDefinition'
import { MittlereJassInfo } from '@tabletop/mittlere-jass'
import type {
    HydratedMittlereJassGameState,
    MittlereJassProjectedState
} from '@tabletop/mittlere-jass'
import coverImg from '$lib/images/cover.svg'

export const UiDefinition: GameUiDefinition<
    MittlereJassProjectedState,
    HydratedMittlereJassGameState
> = {
    info: {
        ...MittlereJassInfo,
        thumbnailUrl: coverImg,
        clientCapabilities: gameClientCapabilities()
    },
    runtime: async () => {
        return (await import('./runtime.js')).MittlereJassUiRuntime
    }
}
