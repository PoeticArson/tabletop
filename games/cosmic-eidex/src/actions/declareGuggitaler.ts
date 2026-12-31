import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

// The hand is played for the Hearts and the King of Stars alone.
export type DeclareGuggitaler = Type.Static<typeof DeclareGuggitaler>
export const DeclareGuggitaler = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId']),
        Type.Object({
            type: Type.Literal(ActionType.DeclareGuggitaler),
            playerId: Type.String()
        })
    ])
)

export const DeclareGuggitalerValidator = Compile(DeclareGuggitaler)

export function isDeclareGuggitaler(action?: GameAction): action is DeclareGuggitaler {
    return action?.type === ActionType.DeclareGuggitaler
}

export class HydratedDeclareGuggitaler
    extends HydratableAction<typeof DeclareGuggitaler>
    implements DeclareGuggitaler
{
    declare type: ActionType.DeclareGuggitaler
    declare playerId: string

    constructor(data: DeclareGuggitaler) {
        super(data, DeclareGuggitalerValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.declareGuggitaler(this.playerId)
    }
}
