import { Deck, type Card as DeckCard } from '@tabletop/card-games'
import { assertExists } from '@tabletop/common'
import * as Type from 'typebox'

export enum Suit {
    Lizards = 'lizards',
    Ravens = 'ravens',
    Hearts = 'hearts',
    Stars = 'stars'
}

export const SuitSchema = Type.Enum(Suit)

// The order in which the rules settle which power acts first within a rank.
export const Suits: readonly Suit[] = [Suit.Lizards, Suit.Ravens, Suit.Hearts, Suit.Stars]

// The two ways a hand is played without trumps: high cards win, or low cards win.
export enum Direction {
    TopDown = 'topDown',
    BottomUp = 'bottomUp'
}

export const DirectionSchema = Type.Enum(Direction)

// How a hand is played: with a trump suit, or in a direction without trumps.
export type PlayMode = Suit | Direction
export const PlayModeSchema = Type.Union([SuitSchema, DirectionSchema])

export function isDirection(mode: PlayMode): mode is Direction {
    return mode === Direction.TopDown || mode === Direction.BottomUp
}

export function trumpOf(mode: PlayMode): Suit | undefined {
    return isDirection(mode) ? undefined : mode
}

export enum Rank {
    Ace = 'A',
    King = 'K',
    Queen = 'Q',
    Jack = 'J',
    Ten = '10',
    Nine = '9',
    Eight = '8',
    Seven = '7',
    Six = '6'
}

export const PlainOrder: readonly Rank[] = [
    Rank.Ace,
    Rank.King,
    Rank.Queen,
    Rank.Jack,
    Rank.Ten,
    Rank.Nine,
    Rank.Eight,
    Rank.Seven,
    Rank.Six
]

const BottomUpOrder: readonly Rank[] = PlainOrder.toReversed()

const TrumpOrder: readonly Rank[] = [
    Rank.Jack,
    Rank.Nine,
    Rank.Ace,
    Rank.King,
    Rank.Queen,
    Rank.Ten,
    Rank.Eight,
    Rank.Seven,
    Rank.Six
]

const PlainPoints: Readonly<Record<Rank, number>> = {
    [Rank.Ace]: 11,
    [Rank.King]: 4,
    [Rank.Queen]: 3,
    [Rank.Jack]: 2,
    [Rank.Ten]: 10,
    [Rank.Nine]: 0,
    [Rank.Eight]: 0,
    [Rank.Seven]: 0,
    [Rank.Six]: 0
}

const TrumpPoints: Readonly<Record<Rank, number>> = {
    ...PlainPoints,
    [Rank.Jack]: 20,
    [Rank.Nine]: 14
}

const TopDownPoints: Readonly<Record<Rank, number>> = {
    ...PlainPoints,
    [Rank.Eight]: 8
}

const BottomUpPoints: Readonly<Record<Rank, number>> = {
    ...TopDownPoints,
    [Rank.Six]: 11,
    [Rank.Ace]: 0
}

export const LastTrickPoints = 5
export const HandPoints = 157

type CardDefinition = { readonly suit: Suit; readonly rank: Rank }
export type Card = DeckCard<CardDefinition>

export const Pack = new Deck<CardDefinition>(
    Suits.flatMap((suit) => PlainOrder.map((rank) => ({ suit, rank })))
)

export const CardIdSchema = Pack.cardIdSchema

export function card(cardId: string): Card {
    return Pack.card(cardId)
}

export function suitOf(cardId: string): Suit {
    return card(cardId).suit
}

// The turned card decides how the hand is played: an Ace top-down, a 6 bottom-up, any other card
// makes its suit trumps.
export function modeTurnedBy(cardId: string): PlayMode {
    const { suit, rank } = card(cardId)
    switch (rank) {
        case Rank.Ace:
            return Direction.TopDown
        case Rank.Six:
            return Direction.BottomUp
        default:
            return suit
    }
}

// The card that may take the turned card from a Thief who holds it: the 6 of trumps, or without
// trumps the 6 for an Ace and the Ace for a 6 of the same suit.
export function counterpartOf(turnedCard: string): string {
    const { suit, rank } = card(turnedCard)
    return cardOf(suit, rank === Rank.Six ? Rank.Ace : Rank.Six)
}

function cardOf(suit: Suit, rank: Rank): string {
    const found = Pack.cards.find((other) => other.suit === suit && other.rank === rank)
    assertExists(found, `${suit} has every rank`)
    return found.id
}

export function isTrump(cardId: string, mode: PlayMode): boolean {
    return suitOf(cardId) === trumpOf(mode)
}

export function isTrumpJack(cardId: string, mode: PlayMode): boolean {
    return isTrump(cardId, mode) && card(cardId).rank === Rank.Jack
}

// A card the Revaluator has made the highest or the lowest of its suit.
export type RevaluedCard = Type.Static<typeof RevaluedCard>
export const RevaluedCard = Type.Object({
    cardId: CardIdSchema,
    highest: Type.Boolean()
})

// Higher beats lower within a suit.
export function strength(cardId: string, mode: PlayMode, revalued?: RevaluedCard): number {
    const order = rankOrder(cardId, mode)
    if (cardId === revalued?.cardId) {
        return revalued.highest ? order.length + 1 : 0
    }
    return order.length - order.indexOf(card(cardId).rank)
}

function rankOrder(cardId: string, mode: PlayMode): readonly Rank[] {
    if (isTrump(cardId, mode)) {
        return TrumpOrder
    }
    return mode === Direction.BottomUp ? BottomUpOrder : PlainOrder
}

export function cardPoints(cardId: string, mode: PlayMode): number {
    return pointTable(cardId, mode)[card(cardId).rank]
}

function pointTable(cardId: string, mode: PlayMode): Readonly<Record<Rank, number>> {
    switch (mode) {
        case Direction.TopDown:
            return TopDownPoints
        case Direction.BottomUp:
            return BottomUpPoints
        default:
            return isTrump(cardId, mode) ? TrumpPoints : PlainPoints
    }
}

// What the characters change in the points of the cards.
export type CardValues = {
    readonly mode: PlayMode
    // The suit whose points Black Friday has moved to the Ravens of the same rank.
    readonly devalued?: Suit
    readonly guggitaler?: boolean
}

export const KingOfStars = 'stars-K'
const KingOfStarsPoints = 4
export const GuggitalerPoints = 13

export function valueOf(cardId: string, { mode, devalued, guggitaler }: CardValues): number {
    const { suit, rank } = card(cardId)
    if (guggitaler) {
        return cardId === KingOfStars ? KingOfStarsPoints : suit === Suit.Hearts ? 1 : 0
    }
    if (devalued === undefined) {
        return cardPoints(cardId, mode)
    }
    if (suit === Suit.Ravens) {
        return cardPoints(cardId, mode) + cardPoints(cardOf(devalued, rank), mode)
    }
    return suit === devalued ? 0 : cardPoints(cardId, mode)
}

export function pointsOf(cardIds: readonly string[], values: CardValues): number {
    return cardIds.reduce((sum, cardId) => sum + valueOf(cardId, values), 0)
}
