import { card, Direction, isDirection, Rank, Suit, type PlayMode } from '@tabletop/cosmic-eidex'

export const SuitNames: Readonly<Record<Suit, string>> = {
    [Suit.Lizards]: 'Lizards',
    [Suit.Ravens]: 'Ravens',
    [Suit.Hearts]: 'Hearts',
    [Suit.Stars]: 'Stars'
}

const RankNames: Readonly<Record<Rank, string>> = {
    [Rank.Ace]: 'Ace',
    [Rank.King]: 'King',
    [Rank.Queen]: 'Queen',
    [Rank.Jack]: 'Jack',
    [Rank.Ten]: '10',
    [Rank.Nine]: '9',
    [Rank.Eight]: '8',
    [Rank.Seven]: '7',
    [Rank.Six]: '6'
}

export function cardName(cardId: string): string {
    const { rank, suit } = card(cardId)
    return `${RankNames[rank]} of ${SuitNames[suit]}`
}

// The letter printed on the card: D (Dame) on a Queen and B (Bube) on a Jack.
export function printedIndex(rank: Rank): string {
    switch (rank) {
        case Rank.Queen:
            return 'D'
        case Rank.Jack:
            return 'B'
        default:
            return rank
    }
}

export function modeName(mode: PlayMode): string {
    if (isDirection(mode)) {
        return mode === Direction.TopDown ? 'Top-down' : 'Bottom-up'
    }
    return `${SuitNames[mode]} trumps`
}

export function modeSentence(mode: PlayMode): string {
    if (isDirection(mode)) {
        return mode === Direction.TopDown
            ? 'No trumps: high cards win.'
            : 'No trumps: low cards win.'
    }
    return `${SuitNames[mode]} are trumps.`
}
