import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

export type AcceptTradeResult = Type.Static<typeof AcceptTradeResult>
export const AcceptTradeResult = Type.Object({
    traderId: Type.String()
})

// The player asked swaps hands with the Trader.
export type AcceptTrade = Type.Static<typeof AcceptTrade>
export const AcceptTrade = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId', 'revealsInfo']),
        Type.Object({
            type: Type.Literal(ActionType.AcceptTrade),
            playerId: Type.String(),
            revealsInfo: Type.Literal(true),
            metadata: Type.Optional(AcceptTradeResult)
        })
    ])
)

export const AcceptTradeValidator = Compile(AcceptTrade)

export function isAcceptTrade(action?: GameAction): action is AcceptTrade {
    return action?.type === ActionType.AcceptTrade
}

export class HydratedAcceptTrade
    extends HydratableAction<typeof AcceptTrade>
    implements AcceptTrade
{
    declare type: ActionType.AcceptTrade
    declare playerId: string
    declare revealsInfo: true
    declare metadata?: AcceptTradeResult

    constructor(data: AcceptTrade) {
        super(data, AcceptTradeValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        this.metadata = state.acceptTrade(this.playerId)
    }
}
