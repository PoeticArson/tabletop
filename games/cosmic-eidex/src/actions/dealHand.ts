import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { CardIdSchema } from '../components/cards.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

export type DealResult = Type.Static<typeof DealResult>
export const DealResult = Type.Object({
    dealerId: Type.String(),
    hand: Type.Integer({ minimum: 1 }),
    turnedCard: CardIdSchema
})

export type DealHand = Type.Static<typeof DealHand>
export const DealHand = Type.Evaluate(
    Type.Intersect([
        GameAction,
        Type.Object({
            type: Type.Literal(ActionType.DealHand),
            revealsInfo: Type.Literal(true),
            metadata: Type.Optional(DealResult)
        })
    ])
)

export const DealHandValidator = Compile(DealHand)

export function isDealHand(action?: GameAction): action is DealHand {
    return action?.type === ActionType.DealHand
}

export class HydratedDealHand extends HydratableAction<typeof DealHand> implements DealHand {
    declare type: ActionType.DealHand
    declare revealsInfo: true
    declare metadata?: DealResult

    constructor(data: DealHand) {
        super(data, DealHandValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.dealHand(state.getProtectedPrng().random)
        this.metadata = {
            dealerId: state.dealerId,
            hand: state.handNumber(),
            turnedCard: state.turnedCard
        }
    }
}
