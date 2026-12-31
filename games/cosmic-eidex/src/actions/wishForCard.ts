import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { CardIdSchema } from '../components/cards.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

export type WishForCardResult = Type.Static<typeof WishForCardResult>
export const WishForCardResult = Type.Object({
    giverId: Type.String()
})

// The Wishbone names a card, whose holder gives it for one drawn at random from the Wishbone's hand.
export type WishForCard = Type.Static<typeof WishForCard>
export const WishForCard = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId', 'revealsInfo']),
        Type.Object({
            type: Type.Literal(ActionType.WishForCard),
            playerId: Type.String(),
            revealsInfo: Type.Literal(true),
            cardId: CardIdSchema,
            metadata: Type.Optional(WishForCardResult)
        })
    ])
)

export const WishForCardValidator = Compile(WishForCard)

export function isWishForCard(action?: GameAction): action is WishForCard {
    return action?.type === ActionType.WishForCard
}

export class HydratedWishForCard
    extends HydratableAction<typeof WishForCard>
    implements WishForCard
{
    declare type: ActionType.WishForCard
    declare playerId: string
    declare revealsInfo: true
    declare cardId: string
    declare metadata?: WishForCardResult

    constructor(data: WishForCard) {
        super(data, WishForCardValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        this.metadata = state.wishForCard(
            this.playerId,
            this.cardId,
            state.getProtectedPrng().random
        )
    }
}
