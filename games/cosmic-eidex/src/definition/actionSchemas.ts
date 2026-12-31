import type * as Type from 'typebox'
import { BuryCard } from '../actions/buryCard.js'
import { DealHand } from '../actions/dealHand.js'
import { EndHand } from '../actions/endHand.js'
import { PlayCard } from '../actions/playCard.js'
import { PassPower } from '../actions/passPower.js'
import { OfferTrade } from '../actions/offerTrade.js'
import { AcceptTrade } from '../actions/acceptTrade.js'
import { RefuseTrade } from '../actions/refuseTrade.js'
import { ChangeTrumps } from '../actions/changeTrumps.js'
import { PickUpCard } from '../actions/pickUpCard.js'
import { StealTurnedCard } from '../actions/stealTurnedCard.js'
import { GiveUpTurnedCard } from '../actions/giveUpTurnedCard.js'
import { DeclareHotPotato } from '../actions/declareHotPotato.js'
import { SetBustScore } from '../actions/setBustScore.js'
import { DeclareJackpot } from '../actions/declareJackpot.js'
import { WishForCard } from '../actions/wishForCard.js'
import { FireLaser } from '../actions/fireLaser.js'
import { ChooseLead } from '../actions/chooseLead.js'
import { LookAtBuriedCards } from '../actions/lookAtBuriedCards.js'
import { RobGrave } from '../actions/robGrave.js'
import { GiveCard } from '../actions/giveCard.js'
import { ReceiveCards } from '../actions/receiveCards.js'
import { ReturnCards } from '../actions/returnCards.js'
import { AnnounceScore } from '../actions/announceScore.js'
import { RevalueCard } from '../actions/revalueCard.js'
import { DeclareGuggitaler } from '../actions/declareGuggitaler.js'
import { SetDirection } from '../actions/setDirection.js'
import { DevalueSuit } from '../actions/devalueSuit.js'
import { LeadFirstCard } from '../actions/leadFirstCard.js'
import { ActionType } from './actions.js'

export const CosmicEidexActionSchemas = {
    [ActionType.DealHand]: DealHand,
    [ActionType.BuryCard]: BuryCard,
    [ActionType.PlayCard]: PlayCard,
    [ActionType.EndHand]: EndHand,
    [ActionType.PassPower]: PassPower,
    [ActionType.OfferTrade]: OfferTrade,
    [ActionType.AcceptTrade]: AcceptTrade,
    [ActionType.RefuseTrade]: RefuseTrade,
    [ActionType.ChangeTrumps]: ChangeTrumps,
    [ActionType.PickUpCard]: PickUpCard,
    [ActionType.StealTurnedCard]: StealTurnedCard,
    [ActionType.GiveUpTurnedCard]: GiveUpTurnedCard,
    [ActionType.DeclareHotPotato]: DeclareHotPotato,
    [ActionType.SetBustScore]: SetBustScore,
    [ActionType.DeclareJackpot]: DeclareJackpot,
    [ActionType.WishForCard]: WishForCard,
    [ActionType.FireLaser]: FireLaser,
    [ActionType.ChooseLead]: ChooseLead,
    [ActionType.LookAtBuriedCards]: LookAtBuriedCards,
    [ActionType.RobGrave]: RobGrave,
    [ActionType.GiveCard]: GiveCard,
    [ActionType.ReceiveCards]: ReceiveCards,
    [ActionType.ReturnCards]: ReturnCards,
    [ActionType.AnnounceScore]: AnnounceScore,
    [ActionType.RevalueCard]: RevalueCard,
    [ActionType.DeclareGuggitaler]: DeclareGuggitaler,
    [ActionType.SetDirection]: SetDirection,
    [ActionType.DevalueSuit]: DevalueSuit,
    [ActionType.LeadFirstCard]: LeadFirstCard
} satisfies Record<ActionType, Type.TSchema>
