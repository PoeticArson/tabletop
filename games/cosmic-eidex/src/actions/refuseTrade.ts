import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

// The player asked keeps their hand. The Trader may still ask the other player.
export type RefuseTrade = Type.Static<typeof RefuseTrade>
export const RefuseTrade = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId']),
        Type.Object({
            type: Type.Literal(ActionType.RefuseTrade),
            playerId: Type.String()
        })
    ])
)

export const RefuseTradeValidator = Compile(RefuseTrade)

export function isRefuseTrade(action?: GameAction): action is RefuseTrade {
    return action?.type === ActionType.RefuseTrade
}

export class HydratedRefuseTrade
    extends HydratableAction<typeof RefuseTrade>
    implements RefuseTrade
{
    declare type: ActionType.RefuseTrade
    declare playerId: string

    constructor(data: RefuseTrade) {
        super(data, RefuseTradeValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.refuseTrade(this.playerId)
    }
}
