import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

// The Seer looks at what the others have buried and at the lead of the first trick.
export type LookAtBuriedCards = Type.Static<typeof LookAtBuriedCards>
export const LookAtBuriedCards = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['revealsInfo']),
        Type.Object({
            type: Type.Literal(ActionType.LookAtBuriedCards),
            revealsInfo: Type.Literal(true)
        })
    ])
)

export const LookAtBuriedCardsValidator = Compile(LookAtBuriedCards)

export function isLookAtBuriedCards(action?: GameAction): action is LookAtBuriedCards {
    return action?.type === ActionType.LookAtBuriedCards
}

export class HydratedLookAtBuriedCards
    extends HydratableAction<typeof LookAtBuriedCards>
    implements LookAtBuriedCards
{
    declare type: ActionType.LookAtBuriedCards
    declare revealsInfo: true

    constructor(data: LookAtBuriedCards) {
        super(data, LookAtBuriedCardsValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.lookAtBuriedCards()
    }
}
