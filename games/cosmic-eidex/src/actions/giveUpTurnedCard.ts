import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { CardIdSchema } from '../components/cards.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

export type GiveUpTurnedCardResult = Type.Static<typeof GiveUpTurnedCardResult>
export const GiveUpTurnedCardResult = Type.Object({
    thiefId: Type.String(),
    givenCardId: CardIdSchema,
    stolenCardId: CardIdSchema
})

// A Thief who already holds the card that sets trumps has it stolen by the lowest trump, or by its
// counterpart when the hand has no trumps.
export type GiveUpTurnedCard = Type.Static<typeof GiveUpTurnedCard>
export const GiveUpTurnedCard = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId', 'revealsInfo']),
        Type.Object({
            type: Type.Literal(ActionType.GiveUpTurnedCard),
            playerId: Type.String(),
            revealsInfo: Type.Literal(true),
            metadata: Type.Optional(GiveUpTurnedCardResult)
        })
    ])
)

export const GiveUpTurnedCardValidator = Compile(GiveUpTurnedCard)

export function isGiveUpTurnedCard(action?: GameAction): action is GiveUpTurnedCard {
    return action?.type === ActionType.GiveUpTurnedCard
}

export class HydratedGiveUpTurnedCard
    extends HydratableAction<typeof GiveUpTurnedCard>
    implements GiveUpTurnedCard
{
    declare type: ActionType.GiveUpTurnedCard
    declare playerId: string
    declare revealsInfo: true
    declare metadata?: GiveUpTurnedCardResult

    constructor(data: GiveUpTurnedCard) {
        super(data, GiveUpTurnedCardValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        this.metadata = state.giveUpTurnedCard(this.playerId)
    }
}
