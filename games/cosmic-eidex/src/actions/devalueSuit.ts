import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { DevaluedSuitSchema, type DevaluedSuit } from '../components/characters.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

// Black Friday moves the points of a suit to the Ravens of the same rank.
export type DevalueSuit = Type.Static<typeof DevalueSuit>
export const DevalueSuit = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId']),
        Type.Object({
            type: Type.Literal(ActionType.DevalueSuit),
            playerId: Type.String(),
            suit: DevaluedSuitSchema
        })
    ])
)

export const DevalueSuitValidator = Compile(DevalueSuit)

export function isDevalueSuit(action?: GameAction): action is DevalueSuit {
    return action?.type === ActionType.DevalueSuit
}

export class HydratedDevalueSuit
    extends HydratableAction<typeof DevalueSuit>
    implements DevalueSuit
{
    declare type: ActionType.DevalueSuit
    declare playerId: string
    declare suit: DevaluedSuit

    constructor(data: DevalueSuit) {
        super(data, DevalueSuitValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.devalueSuit(this.playerId, this.suit)
    }
}
