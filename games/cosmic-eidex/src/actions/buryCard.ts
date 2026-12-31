import { GameAction, HydratableAction, Visibility } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { CardIdSchema } from '../components/cards.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

// Everyone buries at once; the table sees that a card was buried, not which.
export type BuryCard = Type.Static<typeof BuryCard>
export const BuryCard = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId']),
        Type.Object({
            type: Type.Literal(ActionType.BuryCard),
            playerId: Type.String(),
            cardId: Visibility.protect(CardIdSchema, { policy: Visibility.Policy.Actor })
        })
    ])
)

export const BuryCardValidator = Compile(BuryCard)

export function isBuryCard(action?: GameAction): action is BuryCard {
    return action?.type === ActionType.BuryCard
}

export function buryingGroup(state: HydratedCosmicEidexGameState): string {
    return `burying-${state.handNumber()}`
}

export class HydratedBuryCard extends HydratableAction<typeof BuryCard> implements BuryCard {
    declare type: ActionType.BuryCard
    declare playerId: string
    declare cardId: string

    constructor(data: BuryCard) {
        super(data, BuryCardValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.buryCard(this.playerId, this.cardId)
    }
}
