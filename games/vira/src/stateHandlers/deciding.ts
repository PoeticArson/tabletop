import { type HydratedAction, type MachineStateHandler, MachineContext } from '@tabletop/common'
import { HydratedExchange, isExchange } from '../actions/exchange.js'
import { HydratedStand, isStand } from '../actions/stand.js'
import { HydratedSurrender, isSurrender } from '../actions/surrender.js'
import { ActionType } from '../definition/actions.js'
import { MachineState } from '../definition/states.js'
import type { HydratedViraGameState } from '../model/gameState.js'
import { toOpponentsExchange } from './transitions.js'

type DecidingAction = HydratedStand | HydratedSurrender | HydratedExchange

// Pagat: after exchanging the declarer plays, surrenders or, while part of the stock remains,
// exchanges again (omköp).
export class DecidingStateHandler implements MachineStateHandler<
    DecidingAction,
    HydratedViraGameState
> {
    isValidAction(action: HydratedAction): action is DecidingAction {
        return isStand(action) || isSurrender(action) || isExchange(action)
    }

    validActionsForPlayer(
        playerId: string,
        context: MachineContext<HydratedViraGameState>
    ): ActionType[] {
        const state = context.gameState
        if (!state.isDeclarer(playerId)) {
            return []
        }
        const actions = [ActionType.Stand, ActionType.Surrender]
        if (state.mayDeclarerExchange()) {
            actions.push(ActionType.Exchange)
        }
        return actions
    }

    enter(context: MachineContext<HydratedViraGameState>) {
        const state = context.gameState
        state.beginTurn(state.currentDeclarerId())
    }

    onAction(action: DecidingAction, context: MachineContext<HydratedViraGameState>): MachineState {
        const state = context.gameState
        state.finishTurn()
        if (isSurrender(action)) {
            return MachineState.EndingHand
        }
        return isExchange(action) ? MachineState.Deciding : toOpponentsExchange(state)
    }
}
