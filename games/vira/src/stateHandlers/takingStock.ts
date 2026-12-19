import {
    ActionSource,
    type HydratedAction,
    type MachineStateHandler,
    MachineContext
} from '@tabletop/common'
import { HydratedTakeStock, isTakeStock, TakeStock } from '../actions/takeStock.js'
import { ActionType } from '../definition/actions.js'
import { MachineState } from '../definition/states.js'
import type { HydratedViraGameState } from '../model/gameState.js'

export class TakingStockStateHandler implements MachineStateHandler<
    HydratedTakeStock,
    HydratedViraGameState
> {
    isValidAction(action: HydratedAction): action is HydratedTakeStock {
        return isTakeStock(action) && action.source === ActionSource.System
    }

    validActionsForPlayer(): ActionType[] {
        return []
    }

    enter(context: MachineContext<HydratedViraGameState>) {
        context.addSystemAction(TakeStock, { revealsInfo: true })
    }

    onAction(): MachineState {
        return MachineState.Discarding
    }
}
