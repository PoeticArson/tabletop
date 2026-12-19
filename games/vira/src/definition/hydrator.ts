import { GameAction, type GameHydrator, type HydratedAction } from '@tabletop/common'
import { HydratedBid, isBid } from '../actions/bid.js'
import { HydratedDealHand, isDealHand } from '../actions/dealHand.js'
import { HydratedDiscard, isDiscard } from '../actions/discard.js'
import { HydratedEndHand, isEndHand } from '../actions/endHand.js'
import { HydratedExchange, isExchange } from '../actions/exchange.js'
import { HydratedNameTrump, isNameTrump } from '../actions/nameTrump.js'
import { HydratedPass, isPass } from '../actions/pass.js'
import { HydratedPlayCard, isPlayCard } from '../actions/playCard.js'
import { HydratedShowHand, isShowHand } from '../actions/showHand.js'
import { HydratedStand, isStand } from '../actions/stand.js'
import { HydratedSurrender, isSurrender } from '../actions/surrender.js'
import { HydratedTakeStock, isTakeStock } from '../actions/takeStock.js'
import { HydratedViraGameState, type ViraProjectedState } from '../model/gameState.js'

export class ViraHydrator implements GameHydrator<ViraProjectedState, HydratedViraGameState> {
    hydrateAction(data: GameAction): HydratedAction {
        switch (true) {
            case isDealHand(data):
                return new HydratedDealHand(data)
            case isBid(data):
                return new HydratedBid(data)
            case isPass(data):
                return new HydratedPass(data)
            case isNameTrump(data):
                return new HydratedNameTrump(data)
            case isTakeStock(data):
                return new HydratedTakeStock(data)
            case isDiscard(data):
                return new HydratedDiscard(data)
            case isExchange(data):
                return new HydratedExchange(data)
            case isStand(data):
                return new HydratedStand(data)
            case isSurrender(data):
                return new HydratedSurrender(data)
            case isShowHand(data):
                return new HydratedShowHand(data)
            case isPlayCard(data):
                return new HydratedPlayCard(data)
            case isEndHand(data):
                return new HydratedEndHand(data)
            default:
                throw new Error(`Unknown action type ${data.type}`)
        }
    }

    hydrateState(state: ViraProjectedState): HydratedViraGameState {
        return new HydratedViraGameState(state)
    }
}
