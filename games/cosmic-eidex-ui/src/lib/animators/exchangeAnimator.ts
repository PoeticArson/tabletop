import { prefersReducedMotion } from 'svelte/motion'
import type { GameAction } from '@tabletop/common'
import {
    Character,
    isAcceptTrade,
    isGiveCard,
    isGiveUpTurnedCard,
    isPlayCard,
    isReturnCards,
    isRobGrave,
    isStealTurnedCard,
    isWishForCard,
    type HydratedCosmicEidexGameState
} from '@tabletop/cosmic-eidex'
import type { AnimationContext } from '@tabletop/frontend-components'
import { JackpotPile } from '$lib/utils/trickMotion.js'
import { centerOf, type CardPlaces } from './cardPlaces.js'
import { layoutWidthOf, type CardFlights, type CardSpot, type Flight } from './flights.js'

const Crossing = 0.6
// More backs than this would hide the hands they cross between.
const MostBacks = 5

type Passing = { from: string; to: string; cardId?: string; count?: number }

// The cards an exchange moves, face up when the whole table knows them.
export function passings(
    action: GameAction | undefined,
    from: HydratedCosmicEidexGameState
): Passing[] {
    if (isStealTurnedCard(action) && action.metadata) {
        const { victimId, stolenCardId } = action.metadata
        return [
            { from: victimId, to: action.playerId, cardId: stolenCardId },
            { from: action.playerId, to: victimId }
        ]
    }
    if (isGiveUpTurnedCard(action) && action.metadata) {
        const { thiefId, givenCardId, stolenCardId } = action.metadata
        return [
            { from: action.playerId, to: thiefId, cardId: stolenCardId },
            { from: thiefId, to: action.playerId, cardId: givenCardId }
        ]
    }
    if (isWishForCard(action) && action.metadata) {
        const { giverId } = action.metadata
        return [
            { from: giverId, to: action.playerId, cardId: action.cardId },
            { from: action.playerId, to: giverId }
        ]
    }
    if (isGiveCard(action)) {
        const hostId = from.ownerOf(Character.TeaParty)
        return hostId === undefined ? [] : [{ from: action.playerId, to: hostId }]
    }
    if (isReturnCards(action)) {
        return action.gifts.map(({ toId }) => ({ from: action.playerId, to: toId }))
    }
    if (isAcceptTrade(action) && action.metadata) {
        const { traderId } = action.metadata
        const count = Math.min(from.player(traderId).handCount, MostBacks)
        return [
            { from: traderId, to: action.playerId, count },
            { from: action.playerId, to: traderId, count }
        ]
    }
    return []
}

// Cards that change hands cross the table at the same time. A jackpot goes to whoever takes the
// card that wins it, after the trick has gone.
export class ExchangeAnimator {
    constructor(
        private places: CardPlaces,
        private flights: CardFlights
    ) {}

    async onGameStateChange({
        from,
        to,
        action,
        animationContext
    }: {
        from?: HydratedCosmicEidexGameState
        to: HydratedCosmicEidexGameState
        action?: GameAction
        animationContext: AnimationContext
    }) {
        if (!from || !action || prefersReducedMotion.current) {
            return
        }
        const flights: Flight[] = passings(action, from).flatMap((passing, index) => {
            const start = this.startOf(passing)
            const landing = this.flights.landingFor(passing.to)
            const { cardId, count } = passing
            return start && landing
                ? [
                      {
                          key: `${action.id}-${index}`,
                          ...(cardId === undefined ? {} : { cardId }),
                          ...(count === undefined ? {} : { count }),
                          from: start,
                          to: landing,
                          at: 0,
                          duration: Crossing
                      }
                  ]
                : []
        })
        await this.flights.launch(
            [...flights, ...this.robbery(action), ...this.jackpotFlight(action, from, to)],
            animationContext.finalTimeline,
            animationContext
        )
    }

    private startOf({ from, cardId }: Passing): CardSpot | undefined {
        const held = cardId === undefined ? undefined : this.places.heldElement(cardId)
        return held
            ? { element: held, cardWidth: layoutWidthOf(held) }
            : this.flights.landingFor(from)
    }

    // The Grave Robber's card goes to the victim's buried place as theirs goes to the robber.
    private robbery(action: GameAction): Flight[] {
        if (!isRobGrave(action)) {
            return []
        }
        const grave = this.places.buriedCardOf(action.victimId)
        const hand = this.flights.landingFor(action.playerId)
        if (!grave || !hand) {
            return []
        }
        const buried = { element: grave, cardWidth: centerOf(grave).width }
        const timing = { at: 0, duration: Crossing }
        return [
            { key: `${action.id}-buried`, from: hand, to: buried, ...timing },
            { key: `${action.id}-robbed`, from: buried, to: hand, ...timing }
        ]
    }

    private jackpotFlight(
        action: GameAction,
        from: HydratedCosmicEidexGameState,
        to: HydratedCosmicEidexGameState
    ): Flight[] {
        const winnerId = from.jackpot?.winnerId === undefined ? to.jackpot?.winnerId : undefined
        const pile = this.places.trickPileOf(JackpotPile)
        const landing = winnerId === undefined ? undefined : this.places.trickPileOf(winnerId)
        const tricks = to.tricks.filter((trick) => trick.toJackpot).length
        if (!isPlayCard(action) || !pile || !landing || tricks === 0) {
            return []
        }
        return [
            {
                key: `${action.id}-jackpot`,
                count: Math.min(tricks + 1, MostBacks),
                from: { element: pile, cardWidth: centerOf(pile).width },
                to: { element: landing, cardWidth: centerOf(landing).width },
                at: 0,
                duration: Crossing
            }
        ]
    }
}
