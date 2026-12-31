import { GameAction, HydratableAction, Visibility } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { CardIdSchema } from '../components/cards.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

export type CardGift = Type.Static<typeof CardGift>
export const CardGift = Type.Object({
    toId: Type.String(),
    cardId: Visibility.protect(CardIdSchema, { policy: Visibility.Policy.Actor })
})

// The Tea Party gives each of the others a card, perhaps the one they gave.
export type ReturnCards = Type.Static<typeof ReturnCards>
export const ReturnCards = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId', 'revealsInfo']),
        Type.Object({
            type: Type.Literal(ActionType.ReturnCards),
            playerId: Type.String(),
            revealsInfo: Type.Literal(true),
            gifts: Type.Array(CardGift)
        })
    ])
)

export const ReturnCardsValidator = Compile(ReturnCards)

export function isReturnCards(action?: GameAction): action is ReturnCards {
    return action?.type === ActionType.ReturnCards
}

export class HydratedReturnCards
    extends HydratableAction<typeof ReturnCards>
    implements ReturnCards
{
    declare type: ActionType.ReturnCards
    declare playerId: string
    declare revealsInfo: true
    declare gifts: CardGift[]

    constructor(data: ReturnCards) {
        super(data, ReturnCardsValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.returnCards(this.playerId, this.gifts)
    }
}
