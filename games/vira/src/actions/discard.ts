import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { GameAction, HydratableAction, Visibility } from '@tabletop/common'
import { CardIdSchema } from '../components/cards.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedViraGameState } from '../model/gameState.js'

// The declarer discards down to their playing hand without drawing: 13 cards in vira, one in a
// petite misär. Only they see which.
export type Discard = Type.Static<typeof Discard>
export const Discard = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId']),
        Type.Object({
            type: Type.Literal(ActionType.Discard),
            playerId: Type.String(),
            cardIds: Visibility.protect(Type.Array(CardIdSchema), {
                policy: Visibility.Policy.Actor
            })
        })
    ])
)

export const DiscardValidator = Compile(Discard)

export function isDiscard(action?: GameAction): action is Discard {
    return action?.type === ActionType.Discard
}

export class HydratedDiscard extends HydratableAction<typeof Discard> implements Discard {
    declare type: ActionType.Discard
    declare playerId: string
    declare cardIds: string[]

    constructor(data: Discard) {
        super(data, DiscardValidator)
    }

    apply(state: HydratedViraGameState) {
        state.discard(this.playerId, this.cardIds)
    }
}
