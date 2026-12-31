import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

// The Tea Party picks up the cards both others have given.
export type ReceiveCards = Type.Static<typeof ReceiveCards>
export const ReceiveCards = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['revealsInfo']),
        Type.Object({
            type: Type.Literal(ActionType.ReceiveCards),
            revealsInfo: Type.Literal(true)
        })
    ])
)

export const ReceiveCardsValidator = Compile(ReceiveCards)

export function isReceiveCards(action?: GameAction): action is ReceiveCards {
    return action?.type === ActionType.ReceiveCards
}

export class HydratedReceiveCards
    extends HydratableAction<typeof ReceiveCards>
    implements ReceiveCards
{
    declare type: ActionType.ReceiveCards
    declare revealsInfo: true

    constructor(data: ReceiveCards) {
        super(data, ReceiveCardsValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.receiveCards()
    }
}
