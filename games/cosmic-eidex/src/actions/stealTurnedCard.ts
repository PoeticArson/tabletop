import { GameAction, HydratableAction, Visibility } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { CardIdSchema } from '../components/cards.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

export type StealTurnedCardResult = Type.Static<typeof StealTurnedCardResult>
export const StealTurnedCardResult = Type.Object({
    victimId: Type.String(),
    stolenCardId: CardIdSchema
})

// The Thief takes the card that sets trumps from its holder, for a card given face down.
export type StealTurnedCard = Type.Static<typeof StealTurnedCard>
export const StealTurnedCard = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId', 'revealsInfo']),
        Type.Object({
            type: Type.Literal(ActionType.StealTurnedCard),
            playerId: Type.String(),
            revealsInfo: Type.Literal(true),
            givenCardId: Visibility.protect(CardIdSchema, { policy: Visibility.Policy.Actor }),
            metadata: Type.Optional(StealTurnedCardResult)
        })
    ])
)

export const StealTurnedCardValidator = Compile(StealTurnedCard)

export function isStealTurnedCard(action?: GameAction): action is StealTurnedCard {
    return action?.type === ActionType.StealTurnedCard
}

export class HydratedStealTurnedCard
    extends HydratableAction<typeof StealTurnedCard>
    implements StealTurnedCard
{
    declare type: ActionType.StealTurnedCard
    declare playerId: string
    declare revealsInfo: true
    declare givenCardId: string
    declare metadata?: StealTurnedCardResult

    constructor(data: StealTurnedCard) {
        super(data, StealTurnedCardValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        this.metadata = state.stealTurnedCard(this.playerId, this.givenCardId)
    }
}
