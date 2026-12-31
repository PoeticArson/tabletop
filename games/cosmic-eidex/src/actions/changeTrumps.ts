import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { CardIdSchema } from '../components/cards.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

export type ChangeTrumpsResult = Type.Static<typeof ChangeTrumpsResult>
export const ChangeTrumpsResult = Type.Object({
    turned: Type.Array(CardIdSchema)
})

// The Trumphator turns the second card from the bottom, which now sets trumps. When it changes
// nothing, the third is turned as well.
export type ChangeTrumps = Type.Static<typeof ChangeTrumps>
export const ChangeTrumps = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId', 'revealsInfo']),
        Type.Object({
            type: Type.Literal(ActionType.ChangeTrumps),
            playerId: Type.String(),
            revealsInfo: Type.Literal(true),
            metadata: Type.Optional(ChangeTrumpsResult)
        })
    ])
)

export const ChangeTrumpsValidator = Compile(ChangeTrumps)

export function isChangeTrumps(action?: GameAction): action is ChangeTrumps {
    return action?.type === ActionType.ChangeTrumps
}

export class HydratedChangeTrumps
    extends HydratableAction<typeof ChangeTrumps>
    implements ChangeTrumps
{
    declare type: ActionType.ChangeTrumps
    declare playerId: string
    declare revealsInfo: true
    declare metadata?: ChangeTrumpsResult

    constructor(data: ChangeTrumps) {
        super(data, ChangeTrumpsValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        this.metadata = state.changeTrumps(this.playerId)
    }
}
