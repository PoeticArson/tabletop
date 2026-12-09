import { card, strength, Suits, type Suit } from '@tabletop/mittlere-jass'

const BlockSize = 100

// A hand in suit blocks, with the trumps last once there are trumps. Within a block the cards run
// from the weakest to the strongest, left to right, or the other way round when `highToLow`.
export function sortHand(
    cardIds: readonly string[],
    trump: Suit | undefined,
    highToLow: boolean
): string[] {
    const blocks = trump === undefined ? Suits : [...Suits.filter((suit) => suit !== trump), trump]
    const key = (cardId: string) => {
        const value = strength(cardId, trump)
        return (
            blocks.indexOf(card(cardId).suit) * BlockSize + (highToLow ? BlockSize - value : value)
        )
    }
    return cardIds.toSorted((a, b) => key(a) - key(b))
}
