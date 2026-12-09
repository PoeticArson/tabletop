import { assert, assertExists, Color, Hydratable, PlayerState, Visibility } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { CardIdSchema } from '../components/cards.js'

export type MittlereJassPlayerState = Type.Static<typeof MittlereJassPlayerState>
export const MittlereJassPlayerState = Type.Object({
    ...PlayerState.properties,
    hand: Visibility.protect(Type.Array(CardIdSchema), { policy: Visibility.Policy.Owner }),
    handCount: Type.Integer({ minimum: 0 }),
    sticks: Type.Integer({ minimum: 0 }),
    potatoes: Type.Integer({ minimum: 0 })
})

export const MittlereJassProjectedPlayerState =
    Visibility.createProjectionSchema(MittlereJassPlayerState)
export type MittlereJassProjectedPlayerState = Type.Static<typeof MittlereJassProjectedPlayerState>
const MittlereJassProjectedPlayerStateValidator = Compile(MittlereJassProjectedPlayerState)

export function newPlayerState(playerId: string, color: Color): MittlereJassPlayerState {
    return { playerId, color, hand: [], handCount: 0, sticks: 0, potatoes: 0 }
}

// Sticks and potatoes cancel each other.
export function netScore(player: Pick<MittlereJassPlayerState, 'sticks' | 'potatoes'>): number {
    return player.sticks - player.potatoes
}

export class HydratedMittlereJassPlayerState
    extends Hydratable<typeof MittlereJassProjectedPlayerState>
    implements MittlereJassProjectedPlayerState
{
    declare playerId: string
    declare color: Color
    declare hand?: string[]
    declare handCount: number
    declare sticks: number
    declare potatoes: number

    constructor(data: MittlereJassProjectedPlayerState) {
        super(data, MittlereJassProjectedPlayerStateValidator)
    }

    knownHand(): string[] {
        assertExists(this.hand, `Player ${this.playerId}'s hand is hidden`)
        return this.hand
    }

    takeIntoHand(cardIds: readonly string[]) {
        this.knownHand().push(...cardIds)
        this.handCount += cardIds.length
    }

    removeFromHand(cardId: string) {
        const hand = this.knownHand()
        const index = hand.indexOf(cardId)
        assert(index >= 0, `Player ${this.playerId} has no ${cardId} in hand`)
        hand.splice(index, 1)
        this.handCount -= 1
    }

    clearHand() {
        this.hand = []
        this.handCount = 0
    }

    score(): number {
        return netScore(this)
    }
}
