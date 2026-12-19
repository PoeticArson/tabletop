import { type HydratedAction, type MachineStateHandler, MachineContext } from '@tabletop/common'
import { HydratedNameTrump, isNameTrump } from '../actions/nameTrump.js'
import { HydratedSurrender, isSurrender } from '../actions/surrender.js'
import { ActionType } from '../definition/actions.js'
import { MachineState } from '../definition/states.js'
import type { HydratedViraGameState } from '../model/gameState.js'
import { afterTrump } from './transitions.js'

type NamingTrumpAction = HydratedNameTrump | HydratedSurrender

export class NamingTrumpStateHandler implements MachineStateHandler<
    NamingTrumpAction,
    HydratedViraGameState
> {
    isValidAction(action: HydratedAction): action is NamingTrumpAction {
        return isNameTrump(action) || isSurrender(action)
    }

    validActionsForPlayer(
        playerId: string,
        context: MachineContext<HydratedViraGameState>
    ): ActionType[] {
        const state = context.gameState
        if (!state.isDeclarer(playerId)) {
            return []
        }
        return state.maySurrenderAnyTime(playerId)
            ? [ActionType.NameTrump, ActionType.Surrender]
            : [ActionType.NameTrump]
    }

    enter(context: MachineContext<HydratedViraGameState>) {
        const state = context.gameState
        state.beginTurn(state.currentDeclarerId())
    }

    onAction(
        action: NamingTrumpAction,
        context: MachineContext<HydratedViraGameState>
    ): MachineState {
        const state = context.gameState
        state.finishTurn()
        if (isSurrender(action)) {
            return MachineState.EndingHand
        }
        return afterTrump(state)
    }
}
