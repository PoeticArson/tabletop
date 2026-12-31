import { card, Direction, strength, Suits, trumpOf, type PlayMode } from '@tabletop/cosmic-eidex'

const BlockSize = 100

// A hand in suit blocks, with the trumps last. Each block runs from its weakest card to its
// strongest, left to right, or the other way round when `highToLow`. Bottom-up hands keep the
// printed order, 6 to Ace.
export function sortHand(cardIds: readonly string[], mode: PlayMode, highToLow: boolean): string[] {
    const trump = trumpOf(mode)
    const blocks = trump === undefined ? Suits : [...Suits.filter((suit) => suit !== trump), trump]
    const order = mode === Direction.BottomUp ? Direction.TopDown : mode
    const key = (cardId: string) => {
        const value = strength(cardId, order)
        return (
            blocks.indexOf(card(cardId).suit) * BlockSize + (highToLow ? BlockSize - value : value)
        )
    }
    return cardIds.toSorted((a, b) => key(a) - key(b))
}
