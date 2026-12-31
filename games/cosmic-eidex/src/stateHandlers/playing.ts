import type { HydratedAction, MachineContext, MachineStateHandler } from '@tabletop/common'
import { type HydratedPlayCard, isPlayCard } from '../actions/playCard.js'
import { ActionType } from '../definition/actions.js'
import type { MachineState } from '../definition/states.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

export class PlayingStateHandler implements MachineStateHandler<
    HydratedPlayCard,
    HydratedCosmicEidexGameState
> {
    isValidAction(action: HydratedAction): action is HydratedPlayCard {
        return isPlayCard(action)
    }

    validActionsForPlayer(
        playerId: string,
        { gameState }: MachineContext<HydratedCosmicEidexGameState>
    ): ActionType[] {
        return playerId === gameState.nextToPlay() ? [ActionType.PlayCard] : []
    }

    enter({ gameState }: MachineContext<HydratedCosmicEidexGameState>) {
        gameState.beginTurn()
    }

    onAction(
        _action: HydratedPlayCard,
        { gameState }: MachineContext<HydratedCosmicEidexGameState>
    ): MachineState {
        gameState.finishTurn()
        return gameState.phase()
    }
}
