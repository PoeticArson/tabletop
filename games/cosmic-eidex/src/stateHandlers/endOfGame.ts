import {
    assertExists,
    GameResult,
    type HydratedAction,
    type MachineContext,
    type MachineStateHandler
} from '@tabletop/common'
import type { ActionType } from '../definition/actions.js'
import type { MachineState } from '../definition/states.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

export class EndOfGameStateHandler implements MachineStateHandler<
    HydratedAction,
    HydratedCosmicEidexGameState
> {
    isValidAction(_action: HydratedAction): _action is HydratedAction {
        return false
    }

    validActionsForPlayer(): ActionType[] {
        return []
    }

    enter({ gameState }: MachineContext<HydratedCosmicEidexGameState>) {
        const winnerId = gameState.winnerId()
        assertExists(winnerId, 'The game ends when a player has won it')
        gameState.result = GameResult.Win
        gameState.winningPlayerIds = [winnerId]
        gameState.activePlayerIds = []
    }

    onAction(): MachineState {
        throw Error('No actions are valid at the end of the game')
    }
}
