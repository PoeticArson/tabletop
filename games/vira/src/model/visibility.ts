import type { Visibility } from '@tabletop/common'
import type { ViraGameState } from './gameState.js'
import { ShownHandPolicy } from './playerState.js'

// A hand is seen by everyone once laid face up, and by the other opponent while the opponents
// consult in solo grande misär ouverte royale.
function isShownHand(context: Visibility.PolicyContext<ViraGameState>): boolean {
    const { root, parent, perspective } = context
    if (typeof parent !== 'object' || parent === null || !('playerId' in parent)) {
        return false
    }
    const ownerId = parent.playerId
    if (root.shownHandId === ownerId) {
        return true
    }
    return (
        perspective.kind === 'player' &&
        typeof ownerId === 'string' &&
        root.consultingIds.includes(perspective.playerId) &&
        root.consultingIds.includes(ownerId)
    )
}

export const ViraVisibilityPolicies = {
    [ShownHandPolicy]: isShownHand
}
