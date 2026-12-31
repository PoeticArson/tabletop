import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { PlayDirectionSchema, type PlayDirection } from '../components/characters.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

// The Compass decides which way round the table the play goes.
export type SetDirection = Type.Static<typeof SetDirection>
export const SetDirection = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId']),
        Type.Object({
            type: Type.Literal(ActionType.SetDirection),
            playerId: Type.String(),
            direction: PlayDirectionSchema
        })
    ])
)

export const SetDirectionValidator = Compile(SetDirection)

export function isSetDirection(action?: GameAction): action is SetDirection {
    return action?.type === ActionType.SetDirection
}

export class HydratedSetDirection
    extends HydratableAction<typeof SetDirection>
    implements SetDirection
{
    declare type: ActionType.SetDirection
    declare playerId: string
    declare direction: PlayDirection

    constructor(data: SetDirection) {
        super(data, SetDirectionValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.setDirection(this.playerId, this.direction)
    }
}
