import type { HydratedAction, MachineContext, MachineStateHandler } from '@tabletop/common'
import { type HydratedBuryCard, isBuryCard } from '../actions/buryCard.js'
import { type HydratedChooseLead, isChooseLead } from '../actions/chooseLead.js'
import { ActionType } from '../definition/actions.js'
import type { MachineState } from '../definition/states.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

type BuryingAction = HydratedBuryCard | HydratedChooseLead

// Everyone buries at once, but the Seer after the rest. A leader whose first card the Seer sees
// settles it before burying.
export class BuryingStateHandler implements MachineStateHandler<
    BuryingAction,
    HydratedCosmicEidexGameState
> {
    isValidAction(
        action: HydratedAction,
        context: MachineContext<HydratedCosmicEidexGameState>
    ): action is BuryingAction {
        return (
            (isBuryCard(action) || isChooseLead(action)) &&
            this.validActionsForPlayer(action.playerId, context).includes(action.type)
        )
    }

    validActionsForPlayer(
        playerId: string,
        { gameState }: MachineContext<HydratedCosmicEidexGameState>
    ): ActionType[] {
        if (!gameState.playersToBury().includes(playerId)) {
            return []
        }
        return [gameState.mustChooseLead(playerId) ? ActionType.ChooseLead : ActionType.BuryCard]
    }

    enter({ gameState }: MachineContext<HydratedCosmicEidexGameState>) {
        gameState.activePlayerIds = gameState.playersToBury()
    }

    onAction(
        _action: BuryingAction,
        { gameState }: MachineContext<HydratedCosmicEidexGameState>
    ): MachineState {
        return gameState.phase()
    }
}
