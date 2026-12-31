import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

// The Trader offers another player to swap hands.
export type OfferTrade = Type.Static<typeof OfferTrade>
export const OfferTrade = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId']),
        Type.Object({
            type: Type.Literal(ActionType.OfferTrade),
            playerId: Type.String(),
            toId: Type.String()
        })
    ])
)

export const OfferTradeValidator = Compile(OfferTrade)

export function isOfferTrade(action?: GameAction): action is OfferTrade {
    return action?.type === ActionType.OfferTrade
}

export class HydratedOfferTrade extends HydratableAction<typeof OfferTrade> implements OfferTrade {
    declare type: ActionType.OfferTrade
    declare playerId: string
    declare toId: string

    constructor(data: OfferTrade) {
        super(data, OfferTradeValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.offerTrade(this.playerId, this.toId)
    }
}
