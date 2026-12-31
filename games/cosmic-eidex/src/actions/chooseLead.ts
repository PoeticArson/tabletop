import { GameAction, HydratableAction, Visibility } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { CardIdSchema } from '../components/cards.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

// The player who leads the first trick settles the card before burying, for the Seer to see.
export type ChooseLead = Type.Static<typeof ChooseLead>
export const ChooseLead = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId']),
        Type.Object({
            type: Type.Literal(ActionType.ChooseLead),
            playerId: Type.String(),
            cardId: Visibility.protect(CardIdSchema, { policy: Visibility.Policy.Actor })
        })
    ])
)

export const ChooseLeadValidator = Compile(ChooseLead)

export function isChooseLead(action?: GameAction): action is ChooseLead {
    return action?.type === ActionType.ChooseLead
}

export class HydratedChooseLead extends HydratableAction<typeof ChooseLead> implements ChooseLead {
    declare type: ActionType.ChooseLead
    declare playerId: string
    declare cardId: string

    constructor(data: ChooseLead) {
        super(data, ChooseLeadValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.chooseLead(this.playerId, this.cardId)
    }
}
