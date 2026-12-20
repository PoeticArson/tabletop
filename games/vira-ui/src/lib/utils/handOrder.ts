import { card, strength, Suit } from '@tabletop/vira'

const BlockSize = 100
// Black and red suits alternate, so neighbouring blocks are told apart at a glance.
const SuitOrder: readonly Suit[] = [Suit.Spades, Suit.Hearts, Suit.Clubs, Suit.Diamonds]

// A hand in suit blocks, with the trumps last once they are named. Within a block the cards run from
// low to high, left to right, or the other way round when `highToLow`.
export function sortHand(
    cardIds: readonly string[],
    trump: Suit | undefined,
    highToLow: boolean
): string[] {
    const blocks =
        trump === undefined ? SuitOrder : [...SuitOrder.filter((suit) => suit !== trump), trump]
    const key = (cardId: string) => {
        const value = strength(cardId)
        return (
            blocks.indexOf(card(cardId).suit) * BlockSize + (highToLow ? BlockSize - value : value)
        )
    }
    return cardIds.toSorted((a, b) => key(a) - key(b))
}
