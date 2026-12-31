import { GameAction, HydratableAction, Visibility } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { CardIdSchema } from '../components/cards.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

export function teaGroup(state: HydratedCosmicEidexGameState): string {
    return `tea-${state.handNumber()}`
}

// Each of the others gives the Tea Party a card, both at once.
export type GiveCard = Type.Static<typeof GiveCard>
export const GiveCard = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId']),
        Type.Object({
            type: Type.Literal(ActionType.GiveCard),
            playerId: Type.String(),
            cardId: Visibility.protect(CardIdSchema, { policy: Visibility.Policy.Actor })
        })
    ])
)

export const GiveCardValidator = Compile(GiveCard)

export function isGiveCard(action?: GameAction): action is GiveCard {
    return action?.type === ActionType.GiveCard
}

export class HydratedGiveCard extends HydratableAction<typeof GiveCard> implements GiveCard {
    declare type: ActionType.GiveCard
    declare playerId: string
    declare cardId: string

    constructor(data: GiveCard) {
        super(data, GiveCardValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.giveCard(this.playerId, this.cardId)
    }
}
