import { type HydratedAction, type MachineStateHandler, MachineContext } from '@tabletop/common'
import { HydratedNameTrump, isNameTrump } from '../actions/nameTrump.js'
import { ActionType } from '../definition/actions.js'
import { MachineState } from '../definition/states.js'
import type { HydratedViraGameState } from '../model/gameState.js'
import { afterTrump } from './transitions.js'

export class NamingTrumpStateHandler implements MachineStateHandler<
    HydratedNameTrump,
    HydratedViraGameState
> {
    isValidAction(action: HydratedAction): action is HydratedNameTrump {
        return isNameTrump(action)
    }

    validActionsForPlayer(
        playerId: string,
        context: MachineContext<HydratedViraGameState>
    ): ActionType[] {
        return context.gameState.isDeclarer(playerId) ? [ActionType.NameTrump] : []
    }

    enter(context: MachineContext<HydratedViraGameState>) {
        const state = context.gameState
        state.beginTurn(state.currentDeclarerId())
    }

    onAction(
        _action: HydratedNameTrump,
        context: MachineContext<HydratedViraGameState>
    ): MachineState {
        const state = context.gameState
        state.finishTurn()
        return afterTrump(state)
    }
}
