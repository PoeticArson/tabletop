import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

// Leaves a power unused. The Trader, who is asked again after every trick, may stop being asked
// for the rest of the hand. The Trumphator's pass has the face-down cards picked up, which is not
// to be undone.
export type PassPower = Type.Static<typeof PassPower>
export const PassPower = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId', 'revealsInfo']),
        Type.Object({
            type: Type.Literal(ActionType.PassPower),
            playerId: Type.String(),
            restOfHand: Type.Optional(Type.Literal(true)),
            revealsInfo: Type.Optional(Type.Literal(true))
        })
    ])
)

export const PassPowerValidator = Compile(PassPower)

export function isPassPower(action?: GameAction): action is PassPower {
    return action?.type === ActionType.PassPower
}

export class HydratedPassPower extends HydratableAction<typeof PassPower> implements PassPower {
    declare type: ActionType.PassPower
    declare playerId: string
    declare restOfHand?: true
    declare revealsInfo?: true

    constructor(data: PassPower) {
        super(data, PassPowerValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.passPower(this.playerId, this)
    }
}
