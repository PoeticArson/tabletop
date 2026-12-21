import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { GameAction, HydratableAction } from '@tabletop/common'
import { ContractBid } from '../components/contracts.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedViraGameState } from '../model/gameState.js'

// Gallardo: the declarer upgrades a won solo or köpmisär to a higher contract of its type, or keeps
// it by choosing the bid they won.
export type Upgrade = Type.Static<typeof Upgrade>
export const Upgrade = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId']),
        Type.Object({
            type: Type.Literal(ActionType.Upgrade),
            playerId: Type.String(),
            bid: ContractBid
        })
    ])
)

export const UpgradeValidator = Compile(Upgrade)

export function isUpgrade(action?: GameAction): action is Upgrade {
    return action?.type === ActionType.Upgrade
}

export class HydratedUpgrade extends HydratableAction<typeof Upgrade> implements Upgrade {
    declare type: ActionType.Upgrade
    declare playerId: string
    declare bid: ContractBid

    constructor(data: Upgrade) {
        super(data, UpgradeValidator)
    }

    apply(state: HydratedViraGameState) {
        state.upgrade(this.playerId, this.bid)
    }
}
