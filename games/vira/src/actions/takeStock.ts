import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { GameAction, HydratableAction } from '@tabletop/common'
import { ActionType } from '../definition/actions.js'
import type { HydratedViraGameState } from '../model/gameState.js'

// Vira: the declarer picks up the whole stock, unseen by the others.
export type TakeStock = Type.Static<typeof TakeStock>
export const TakeStock = Type.Evaluate(
    Type.Intersect([
        GameAction,
        Type.Object({
            type: Type.Literal(ActionType.TakeStock),
            revealsInfo: Type.Literal(true)
        })
    ])
)

export const TakeStockValidator = Compile(TakeStock)

export function isTakeStock(action?: GameAction): action is TakeStock {
    return action?.type === ActionType.TakeStock
}

export class HydratedTakeStock extends HydratableAction<typeof TakeStock> implements TakeStock {
    declare type: ActionType.TakeStock
    declare revealsInfo: true

    constructor(data: TakeStock) {
        super(data, TakeStockValidator)
    }

    apply(state: HydratedViraGameState) {
        state.takeStock()
    }
}
