import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { CardIdSchema } from '../components/cards.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

export type LeadFirstCardResult = Type.Static<typeof LeadFirstCardResult>
export const LeadFirstCardResult = Type.Object({
    playerId: Type.String(),
    cardId: CardIdSchema
})

// The first card is led for its player: the one shown to the Seer, or one the Laser draws at random.
export type LeadFirstCard = Type.Static<typeof LeadFirstCard>
export const LeadFirstCard = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['revealsInfo']),
        Type.Object({
            type: Type.Literal(ActionType.LeadFirstCard),
            revealsInfo: Type.Literal(true),
            metadata: Type.Optional(LeadFirstCardResult)
        })
    ])
)

export const LeadFirstCardValidator = Compile(LeadFirstCard)

export function isLeadFirstCard(action?: GameAction): action is LeadFirstCard {
    return action?.type === ActionType.LeadFirstCard
}

export class HydratedLeadFirstCard
    extends HydratableAction<typeof LeadFirstCard>
    implements LeadFirstCard
{
    declare type: ActionType.LeadFirstCard
    declare revealsInfo: true
    declare metadata?: LeadFirstCardResult

    constructor(data: LeadFirstCard) {
        super(data, LeadFirstCardValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        this.metadata = state.leadFirstCard(state.getProtectedPrng().random)
    }
}
