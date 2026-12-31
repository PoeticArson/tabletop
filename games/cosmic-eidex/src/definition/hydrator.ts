import type { GameAction, GameHydrator, HydratedAction } from '@tabletop/common'
import { HydratedBuryCard, isBuryCard } from '../actions/buryCard.js'
import { HydratedDealHand, isDealHand } from '../actions/dealHand.js'
import { HydratedEndHand, isEndHand } from '../actions/endHand.js'
import { HydratedPlayCard, isPlayCard } from '../actions/playCard.js'
import { HydratedPassPower, isPassPower } from '../actions/passPower.js'
import { HydratedOfferTrade, isOfferTrade } from '../actions/offerTrade.js'
import { HydratedAcceptTrade, isAcceptTrade } from '../actions/acceptTrade.js'
import { HydratedRefuseTrade, isRefuseTrade } from '../actions/refuseTrade.js'
import { HydratedChangeTrumps, isChangeTrumps } from '../actions/changeTrumps.js'
import { HydratedPickUpCard, isPickUpCard } from '../actions/pickUpCard.js'
import { HydratedStealTurnedCard, isStealTurnedCard } from '../actions/stealTurnedCard.js'
import { HydratedGiveUpTurnedCard, isGiveUpTurnedCard } from '../actions/giveUpTurnedCard.js'
import { HydratedDeclareHotPotato, isDeclareHotPotato } from '../actions/declareHotPotato.js'
import { HydratedSetBustScore, isSetBustScore } from '../actions/setBustScore.js'
import { HydratedDeclareJackpot, isDeclareJackpot } from '../actions/declareJackpot.js'
import { HydratedWishForCard, isWishForCard } from '../actions/wishForCard.js'
import { HydratedFireLaser, isFireLaser } from '../actions/fireLaser.js'
import { HydratedChooseLead, isChooseLead } from '../actions/chooseLead.js'
import { HydratedLookAtBuriedCards, isLookAtBuriedCards } from '../actions/lookAtBuriedCards.js'
import { HydratedRobGrave, isRobGrave } from '../actions/robGrave.js'
import { HydratedGiveCard, isGiveCard } from '../actions/giveCard.js'
import { HydratedReceiveCards, isReceiveCards } from '../actions/receiveCards.js'
import { HydratedReturnCards, isReturnCards } from '../actions/returnCards.js'
import { HydratedAnnounceScore, isAnnounceScore } from '../actions/announceScore.js'
import { HydratedRevalueCard, isRevalueCard } from '../actions/revalueCard.js'
import { HydratedDeclareGuggitaler, isDeclareGuggitaler } from '../actions/declareGuggitaler.js'
import { HydratedSetDirection, isSetDirection } from '../actions/setDirection.js'
import { HydratedDevalueSuit, isDevalueSuit } from '../actions/devalueSuit.js'
import { HydratedLeadFirstCard, isLeadFirstCard } from '../actions/leadFirstCard.js'
import { HydratedCosmicEidexGameState, type CosmicEidexProjectedState } from '../model/gameState.js'

export class CosmicEidexHydrator implements GameHydrator<
    CosmicEidexProjectedState,
    HydratedCosmicEidexGameState
> {
    hydrateAction(data: GameAction): HydratedAction {
        switch (true) {
            case isDealHand(data):
                return new HydratedDealHand(data)
            case isBuryCard(data):
                return new HydratedBuryCard(data)
            case isPlayCard(data):
                return new HydratedPlayCard(data)
            case isEndHand(data):
                return new HydratedEndHand(data)
            case isPassPower(data):
                return new HydratedPassPower(data)
            case isOfferTrade(data):
                return new HydratedOfferTrade(data)
            case isAcceptTrade(data):
                return new HydratedAcceptTrade(data)
            case isRefuseTrade(data):
                return new HydratedRefuseTrade(data)
            case isChangeTrumps(data):
                return new HydratedChangeTrumps(data)
            case isPickUpCard(data):
                return new HydratedPickUpCard(data)
            case isStealTurnedCard(data):
                return new HydratedStealTurnedCard(data)
            case isGiveUpTurnedCard(data):
                return new HydratedGiveUpTurnedCard(data)
            case isDeclareHotPotato(data):
                return new HydratedDeclareHotPotato(data)
            case isSetBustScore(data):
                return new HydratedSetBustScore(data)
            case isDeclareJackpot(data):
                return new HydratedDeclareJackpot(data)
            case isWishForCard(data):
                return new HydratedWishForCard(data)
            case isFireLaser(data):
                return new HydratedFireLaser(data)
            case isChooseLead(data):
                return new HydratedChooseLead(data)
            case isLookAtBuriedCards(data):
                return new HydratedLookAtBuriedCards(data)
            case isRobGrave(data):
                return new HydratedRobGrave(data)
            case isGiveCard(data):
                return new HydratedGiveCard(data)
            case isReceiveCards(data):
                return new HydratedReceiveCards(data)
            case isReturnCards(data):
                return new HydratedReturnCards(data)
            case isAnnounceScore(data):
                return new HydratedAnnounceScore(data)
            case isRevalueCard(data):
                return new HydratedRevalueCard(data)
            case isDeclareGuggitaler(data):
                return new HydratedDeclareGuggitaler(data)
            case isSetDirection(data):
                return new HydratedSetDirection(data)
            case isDevalueSuit(data):
                return new HydratedDevalueSuit(data)
            case isLeadFirstCard(data):
                return new HydratedLeadFirstCard(data)
            default:
                throw new Error(`Unknown action type ${data.type}`)
        }
    }

    hydrateState(state: CosmicEidexProjectedState): HydratedCosmicEidexGameState {
        return new HydratedCosmicEidexGameState(state)
    }
}
