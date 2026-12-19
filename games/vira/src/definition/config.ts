import * as Type from 'typebox'
import {
    BaseConfigurator,
    ConfigOptionType,
    type GameConfig,
    type GameConfigOptions
} from '@tabletop/common'

export const PlayerCount = 3

// A round is three deals, so everyone deals equally.
export enum Rounds {
    Four = '4',
    Eight = '8',
    Twelve = '12'
}

export type ViraGameConfig = Type.Static<typeof ViraGameConfig>
export const ViraGameConfig = Type.Object({
    rounds: Type.Enum(Rounds)
})

export const ViraGameConfigOptions: GameConfigOptions = [
    {
        id: 'rounds',
        type: ConfigOptionType.List,
        name: 'Length',
        description: 'Rounds of three deals, so that everyone deals equally',
        default: Rounds.Four,
        options: [
            { name: '4 rounds (12 deals)', value: Rounds.Four },
            { name: '8 rounds (24 deals)', value: Rounds.Eight },
            { name: '12 rounds (36 deals)', value: Rounds.Twelve }
        ],
        alwaysShow: true
    }
]

export function dealsFor(config: GameConfig | undefined): number {
    const rounds = Object.values(Rounds).find((value) => value === config?.rounds) ?? Rounds.Four
    return Number(rounds) * PlayerCount
}

export class ViraConfigurator extends BaseConfigurator {
    schema = ViraGameConfig
    options = ViraGameConfigOptions
}
