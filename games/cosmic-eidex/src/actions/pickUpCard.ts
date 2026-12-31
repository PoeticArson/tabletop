import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

// A Trumphator who dealt looks at the third card from the bottom before deciding, which gives up
// the chance of turning it.
export type PickUpCard = Type.Static<typeof PickUpCard>
export const PickUpCard = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId', 'revealsInfo']),
        Type.Object({
            type: Type.Literal(ActionType.PickUpCard),
            playerId: Type.String(),
            revealsInfo: Type.Literal(true)
        })
    ])
)

export const PickUpCardValidator = Compile(PickUpCard)

export function isPickUpCard(action?: GameAction): action is PickUpCard {
    return action?.type === ActionType.PickUpCard
}

export class HydratedPickUpCard extends HydratableAction<typeof PickUpCard> implements PickUpCard {
    declare type: ActionType.PickUpCard
    declare playerId: string
    declare revealsInfo: true

    constructor(data: PickUpCard) {
        super(data, PickUpCardValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.pickUpCard(this.playerId)
    }
}
