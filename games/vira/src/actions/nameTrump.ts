import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { GameAction, HydratableAction } from '@tabletop/common'
import { SuitSchema, type Suit } from '../components/cards.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedViraGameState } from '../model/gameState.js'

// The declarer names trumps. After a bid in Preference the game names them, with no player.
export type NameTrump = Type.Static<typeof NameTrump>
export const NameTrump = Type.Evaluate(
    Type.Intersect([
        GameAction,
        Type.Object({
            type: Type.Literal(ActionType.NameTrump),
            suit: SuitSchema
        })
    ])
)

export const NameTrumpValidator = Compile(NameTrump)

export function isNameTrump(action?: GameAction): action is NameTrump {
    return action?.type === ActionType.NameTrump
}

export class HydratedNameTrump extends HydratableAction<typeof NameTrump> implements NameTrump {
    declare type: ActionType.NameTrump
    declare suit: Suit

    constructor(data: NameTrump) {
        super(data, NameTrumpValidator)
    }

    apply(state: HydratedViraGameState) {
        state.nameTrump(this.playerId ?? state.currentDeclarerId(), this.suit)
    }
}
