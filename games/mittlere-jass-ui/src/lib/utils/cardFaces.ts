import { card, Rank, Suit } from '@tabletop/mittlere-jass'

export const SuitNames: Readonly<Record<Suit, string>> = {
    [Suit.Acorns]: 'acorns',
    [Suit.Shields]: 'shields',
    [Suit.Roses]: 'roses',
    [Suit.Bells]: 'bells'
}

const RankNames: Readonly<Record<Rank, string>> = {
    [Rank.Ace]: 'Ace',
    [Rank.King]: 'King',
    [Rank.Ober]: 'Ober',
    [Rank.Under]: 'Under',
    [Rank.Banner]: 'Banner',
    [Rank.Nine]: '9',
    [Rank.Eight]: '8',
    [Rank.Seven]: '7',
    [Rank.Six]: '6'
}

// The index printed in a card's corner.
export function rankLabel(cardId: string): string {
    return card(cardId).rank
}

// A card's spoken name, for its tooltip and accessible name: "Ober of roses".
export function cardName(cardId: string): string {
    const { suit, rank } = card(cardId)
    return `${RankNames[rank]} of ${SuitNames[suit]}`
}

// A card in history and summaries, short: "O roses".
export function shortCardName(cardId: string): string {
    const { suit, rank } = card(cardId)
    return `${rank} ${SuitNames[suit]}`
}

export function capitalized(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1)
}
