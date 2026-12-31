import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

// Whoever takes the Jack of Ravens will lose the hand.
export type DeclareHotPotato = Type.Static<typeof DeclareHotPotato>
export const DeclareHotPotato = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId']),
        Type.Object({
            type: Type.Literal(ActionType.DeclareHotPotato),
            playerId: Type.String()
        })
    ])
)

export const DeclareHotPotatoValidator = Compile(DeclareHotPotato)

export function isDeclareHotPotato(action?: GameAction): action is DeclareHotPotato {
    return action?.type === ActionType.DeclareHotPotato
}

export class HydratedDeclareHotPotato
    extends HydratableAction<typeof DeclareHotPotato>
    implements DeclareHotPotato
{
    declare type: ActionType.DeclareHotPotato
    declare playerId: string

    constructor(data: DeclareHotPotato) {
        super(data, DeclareHotPotatoValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.declareHotPotato(this.playerId)
    }
}
