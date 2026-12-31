import type { CardShape } from '@tabletop/card-games-ui'
import type { Suit } from '@tabletop/cosmic-eidex'
import { Faces, Signs } from '$lib/images/cards.generated.js'

// A card's height for its width, as printed.
export const CardAspect = 498 / 320
export const CosmicCardShape: CardShape = { width: 1, height: CardAspect, corner: 0.075 }

export function faceOf(cardId: string): string {
    return Faces[cardId] ?? ''
}

export function signOf(suit: Suit): string {
    return Signs[suit]
}

export const CardArt: readonly string[] = [...Object.values(Faces), ...Object.values(Signs)]
