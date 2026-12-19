import { type HydratedAction, type MachineStateHandler, MachineContext } from '@tabletop/common'
import { HydratedPlayCard, isPlayCard } from '../actions/playCard.js'
import { HydratedSurrender, isSurrender } from '../actions/surrender.js'
import { ActionType } from '../definition/actions.js'
import { MachineState } from '../definition/states.js'
import type { HydratedViraGameState } from '../model/gameState.js'

type PlayingAction = HydratedPlayCard | HydratedSurrender

export class PlayingStateHandler implements MachineStateHandler<
    PlayingAction,
    HydratedViraGameState
> {
    isValidAction(action: HydratedAction): action is PlayingAction {
        return isPlayCard(action) || isSurrender(action)
    }

    validActionsForPlayer(
        playerId: string,
        context: MachineContext<HydratedViraGameState>
    ): ActionType[] {
        const state = context.gameState
        if (playerId !== state.nextToPlay()) {
            return []
        }
        return state.maySurrenderAnyTime(playerId)
            ? [ActionType.PlayCard, ActionType.Surrender]
            : [ActionType.PlayCard]
    }

    enter(context: MachineContext<HydratedViraGameState>) {
        const state = context.gameState
        state.beginTurn(state.nextToPlay())
    }

    onAction(_action: PlayingAction, context: MachineContext<HydratedViraGameState>): MachineState {
        const state = context.gameState
        state.finishTurn()
        return state.isHandOver() ? MachineState.EndingHand : MachineState.Playing
    }
}
