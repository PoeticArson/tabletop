import {
    BaseConfigurator,
    ConfigOptionType,
    type GameConfig,
    type GameConfigOptions
} from '@tabletop/common'
import * as Type from 'typebox'

export type CosmicEidexGameConfig = Type.Static<typeof CosmicEidexGameConfig>
export const CosmicEidexGameConfig = Type.Object({
    characters: Type.Boolean()
})

export const CosmicEidexGameConfigOptions: GameConfigOptions = [
    {
        id: 'characters',
        type: ConfigOptionType.Boolean,
        name: 'Cosmic Characters',
        description:
            'Each player draws a character and keeps its power for the whole game. Without them you play Basic Eidex.',
        default: true,
        alwaysShow: true
    }
]

export function playsWithCharacters(config: GameConfig | undefined): boolean {
    return config?.characters === true
}

export class CosmicEidexConfigurator extends BaseConfigurator {
    schema = CosmicEidexGameConfig
    options = CosmicEidexGameConfigOptions
}
