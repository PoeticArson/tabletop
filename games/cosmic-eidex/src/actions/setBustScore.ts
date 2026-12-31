import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { BustScoreSchema } from '../components/characters.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

// The Speed Trap sets the score at which a player goes bust.
export type SetBustScore = Type.Static<typeof SetBustScore>
export const SetBustScore = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId']),
        Type.Object({
            type: Type.Literal(ActionType.SetBustScore),
            playerId: Type.String(),
            bustScore: BustScoreSchema
        })
    ])
)

export const SetBustScoreValidator = Compile(SetBustScore)

export function isSetBustScore(action?: GameAction): action is SetBustScore {
    return action?.type === ActionType.SetBustScore
}

export class HydratedSetBustScore
    extends HydratableAction<typeof SetBustScore>
    implements SetBustScore
{
    declare type: ActionType.SetBustScore
    declare playerId: string
    declare bustScore: number

    constructor(data: SetBustScore) {
        super(data, SetBustScoreValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.setBustScore(this.playerId, this.bustScore)
    }
}
