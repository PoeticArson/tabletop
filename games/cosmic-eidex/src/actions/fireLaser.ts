import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

export type FireLaserResult = Type.Static<typeof FireLaserResult>
export const FireLaserResult = Type.Object({
    buriedFor: Type.Array(Type.String()),
    // The players who had to refuse a card that may not be buried, once for each such draw.
    refusedBy: Type.Array(Type.String())
})

// The Laser draws a card at random from each other hand, which is buried for its player.
export type FireLaser = Type.Static<typeof FireLaser>
export const FireLaser = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId', 'revealsInfo']),
        Type.Object({
            type: Type.Literal(ActionType.FireLaser),
            playerId: Type.String(),
            revealsInfo: Type.Literal(true),
            metadata: Type.Optional(FireLaserResult)
        })
    ])
)

export const FireLaserValidator = Compile(FireLaser)

export function isFireLaser(action?: GameAction): action is FireLaser {
    return action?.type === ActionType.FireLaser
}

export class HydratedFireLaser extends HydratableAction<typeof FireLaser> implements FireLaser {
    declare type: ActionType.FireLaser
    declare playerId: string
    declare revealsInfo: true
    declare metadata?: FireLaserResult

    constructor(data: FireLaser) {
        super(data, FireLaserValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        this.metadata = state.fireLaser(this.playerId, state.getProtectedPrng().random)
    }
}
