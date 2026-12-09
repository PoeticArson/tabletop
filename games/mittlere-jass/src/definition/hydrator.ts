import { GameAction, type GameHydrator, type HydratedAction } from '@tabletop/common'
import { HydratedDealHand, isDealHand } from '../actions/dealHand.js'
import { HydratedEndHand, isEndHand } from '../actions/endHand.js'
import { HydratedPlayCard, isPlayCard } from '../actions/playCard.js'
import {
    HydratedMittlereJassGameState,
    type MittlereJassProjectedState
} from '../model/gameState.js'

export class MittlereJassHydrator implements GameHydrator<
    MittlereJassProjectedState,
    HydratedMittlereJassGameState
> {
    hydrateAction(data: GameAction): HydratedAction {
        switch (true) {
            case isDealHand(data):
                return new HydratedDealHand(data)
            case isPlayCard(data):
                return new HydratedPlayCard(data)
            case isEndHand(data):
                return new HydratedEndHand(data)
            default:
                throw new Error(`Unknown action type ${data.type}`)
        }
    }

    hydrateState(state: MittlereJassProjectedState): HydratedMittlereJassGameState {
        return new HydratedMittlereJassGameState(state)
    }
}
