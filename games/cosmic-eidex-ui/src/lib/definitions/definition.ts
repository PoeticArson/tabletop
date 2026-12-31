import {
    gameClientCapabilities,
    type GameUiDefinition
} from '@tabletop/frontend-components/definition/gameUiDefinition'
import { CosmicEidexInfo } from '@tabletop/cosmic-eidex'
import type {
    HydratedCosmicEidexGameState,
    CosmicEidexProjectedState
} from '@tabletop/cosmic-eidex'
import coverImg from '$lib/images/cover.webp'

export const UiDefinition: GameUiDefinition<
    CosmicEidexProjectedState,
    HydratedCosmicEidexGameState
> = {
    info: {
        ...CosmicEidexInfo,
        thumbnailUrl: coverImg,
        clientCapabilities: gameClientCapabilities({ replay: true })
    },
    runtime: async () => {
        return (await import('./runtime.js')).CosmicEidexUiRuntime
    }
}
