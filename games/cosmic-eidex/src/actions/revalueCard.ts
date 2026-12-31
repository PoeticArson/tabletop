import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { CardIdSchema } from '../components/cards.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

// The Revaluator makes a card the highest or the lowest of its suit.
export type RevalueCard = Type.Static<typeof RevalueCard>
export const RevalueCard = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId']),
        Type.Object({
            type: Type.Literal(ActionType.RevalueCard),
            playerId: Type.String(),
            cardId: CardIdSchema,
            highest: Type.Boolean()
        })
    ])
)

export const RevalueCardValidator = Compile(RevalueCard)

export function isRevalueCard(action?: GameAction): action is RevalueCard {
    return action?.type === ActionType.RevalueCard
}

export class HydratedRevalueCard
    extends HydratableAction<typeof RevalueCard>
    implements RevalueCard
{
    declare type: ActionType.RevalueCard
    declare playerId: string
    declare cardId: string
    declare highest: boolean

    constructor(data: RevalueCard) {
        super(data, RevalueCardValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.revalueCard(this.playerId, { cardId: this.cardId, highest: this.highest })
    }
}
