import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { type JackpotCard, JackpotCardSchema } from '../components/characters.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

// Tricks of nothing but Ravens and Lizards will go to a jackpot, with the declarer's buried card.
// Whoever takes the card named wins it.
export type DeclareJackpot = Type.Static<typeof DeclareJackpot>
export const DeclareJackpot = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId']),
        Type.Object({
            type: Type.Literal(ActionType.DeclareJackpot),
            playerId: Type.String(),
            cardId: JackpotCardSchema
        })
    ])
)

export const DeclareJackpotValidator = Compile(DeclareJackpot)

export function isDeclareJackpot(action?: GameAction): action is DeclareJackpot {
    return action?.type === ActionType.DeclareJackpot
}

export class HydratedDeclareJackpot
    extends HydratableAction<typeof DeclareJackpot>
    implements DeclareJackpot
{
    declare type: ActionType.DeclareJackpot
    declare playerId: string
    declare cardId: JackpotCard

    constructor(data: DeclareJackpot) {
        super(data, DeclareJackpotValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.declareJackpot(this.playerId, this.cardId)
    }
}
