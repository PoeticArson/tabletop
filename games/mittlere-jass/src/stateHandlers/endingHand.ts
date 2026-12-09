import {
    ActionSource,
    type HydratedAction,
    type MachineStateHandler,
    MachineContext
} from '@tabletop/common'
import { EndHand, HydratedEndHand, isEndHand } from '../actions/endHand.js'
import { ActionType } from '../definition/actions.js'
import { MachineState } from '../definition/states.js'
import type { HydratedMittlereJassGameState } from '../model/gameState.js'

export class EndingHandStateHandler implements MachineStateHandler<
    HydratedEndHand,
    HydratedMittlereJassGameState
> {
    isValidAction(action: HydratedAction): action is HydratedEndHand {
        return isEndHand(action) && action.source === ActionSource.System
    }

    validActionsForPlayer(): ActionType[] {
        return []
    }

    enter(context: MachineContext<HydratedMittlereJassGameState>) {
        context.addSystemAction(EndHand)
    }

    onAction(
        _action: HydratedEndHand,
        context: MachineContext<HydratedMittlereJassGameState>
    ): MachineState {
        return context.gameState.isLastDeal() ? MachineState.EndOfGame : MachineState.Dealing
    }
}
