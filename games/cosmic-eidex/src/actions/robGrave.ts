import { GameAction, HydratableAction, Visibility } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { CardIdSchema } from '../components/cards.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

// The Grave Robber buries a card for another player and picks up the one they had buried.
export type RobGrave = Type.Static<typeof RobGrave>
export const RobGrave = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId', 'revealsInfo']),
        Type.Object({
            type: Type.Literal(ActionType.RobGrave),
            playerId: Type.String(),
            revealsInfo: Type.Literal(true),
            victimId: Type.String(),
            cardId: Visibility.protect(CardIdSchema, { policy: Visibility.Policy.Actor })
        })
    ])
)

export const RobGraveValidator = Compile(RobGrave)

export function isRobGrave(action?: GameAction): action is RobGrave {
    return action?.type === ActionType.RobGrave
}

export class HydratedRobGrave extends HydratableAction<typeof RobGrave> implements RobGrave {
    declare type: ActionType.RobGrave
    declare playerId: string
    declare revealsInfo: true
    declare victimId: string
    declare cardId: string

    constructor(data: RobGrave) {
        super(data, RobGraveValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.robGrave(this.playerId, this.victimId, this.cardId)
    }
}
