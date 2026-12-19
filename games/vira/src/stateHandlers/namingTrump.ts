import {
    ActionSource,
    type HydratedAction,
    type MachineStateHandler,
    MachineContext
} from '@tabletop/common'
import { HydratedNameTrump, isNameTrump, NameTrump } from '../actions/nameTrump.js'
import { ActionType } from '../definition/actions.js'
import { MachineState } from '../definition/states.js'
import type { HydratedViraGameState } from '../model/gameState.js'
import { afterTrump } from './transitions.js'

// The declarer names trumps. After a bid in Preference there is only one suit to name, so the game
// names it, with no player, in the cascade of the action that led here; the declarer has no turn.
export class NamingTrumpStateHandler implements MachineStateHandler<
    HydratedNameTrump,
    HydratedViraGameState
> {
    isValidAction(
        action: HydratedAction,
        context: MachineContext<HydratedViraGameState>
    ): action is HydratedNameTrump {
        if (!isNameTrump(action)) {
            return false
        }
        const state = context.gameState
        // The game names a sole trump; otherwise the declarer chooses.
        return state.soleTrump() === undefined
            ? action.source === ActionSource.User &&
                  action.playerId !== undefined &&
                  state.isDeclarer(action.playerId)
            : action.source === ActionSource.System && action.playerId === undefined
    }

    validActionsForPlayer(
        playerId: string,
        context: MachineContext<HydratedViraGameState>
    ): ActionType[] {
        const state = context.gameState
        return state.isDeclarer(playerId) && state.soleTrump() === undefined
            ? [ActionType.NameTrump]
            : []
    }

    enter(context: MachineContext<HydratedViraGameState>) {
        const state = context.gameState
        const suit = state.soleTrump()
        if (suit === undefined) {
            state.beginTurn(state.currentDeclarerId())
        } else {
            context.addSystemAction(NameTrump, { suit })
        }
    }

    onAction(
        action: HydratedNameTrump,
        context: MachineContext<HydratedViraGameState>
    ): MachineState {
        const state = context.gameState
        if (action.source === ActionSource.User) {
            state.finishTurn()
        }
        return afterTrump(state)
    }
}
