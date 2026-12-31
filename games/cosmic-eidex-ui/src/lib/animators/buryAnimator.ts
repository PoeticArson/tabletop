import { prefersReducedMotion } from 'svelte/motion'
import type { GameAction } from '@tabletop/common'
import { isBuryCard, isFireLaser, type HydratedCosmicEidexGameState } from '@tabletop/cosmic-eidex'
import type { AnimationContext } from '@tabletop/frontend-components'
import { centerOf, type CardPlaces } from './cardPlaces.js'
import { layoutWidthOf, type CardFlights, type Flight } from './flights.js'

const BuryDuration = 0.36

type Burial = { playerId: string; cardId?: string }

// Whose cards an action buries. The Laser buries one for each of its targets at once.
function burials(action: GameAction | undefined, to: HydratedCosmicEidexGameState): Burial[] {
    if (isBuryCard(action)) {
        return [{ playerId: action.playerId, cardId: action.cardId }]
    }
    return isFireLaser(action)
        ? (action.metadata?.buriedFor ?? []).map((playerId) => ({
              playerId,
              cardId: to.player(playerId).buried?.[0]
          }))
        : []
}

// A buried card goes face down from its player's hand to the place beside their name.
export class BuryAnimator {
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
        const { finalTimeline: timeline } = animationContext
        const flights = burials(action, to).flatMap(({ playerId, cardId }): Flight[] => {
            const held =
                (cardId === undefined ? undefined : this.places.heldElement(cardId)) ??
                this.places.lastBackOf(playerId)
            const landing = this.places.buriedCardOf(playerId)
            if (!held || !landing) {
                return []
            }
            timeline.set(held, { opacity: 0 }, 0)
            return [
                {
                    key: `${action.id}-${playerId}`,
                    from: { element: held, cardWidth: layoutWidthOf(held) },
                    to: { element: landing, cardWidth: centerOf(landing).width },
                    at: 0,
                    duration: BuryDuration
                }
            ]
        })
        await this.flights.launch(flights, timeline, animationContext)
    }
}
