import { describe, expect, it } from 'vitest'
import {
    cardPoints,
    Direction,
    HandPoints,
    LastTrickPoints,
    modeTurnedBy,
    Pack,
    pointsOf,
    strength,
    Suit,
    Suits,
    type PlayMode
} from './cards.js'

const Modes: PlayMode[] = [...Suits, Direction.TopDown, Direction.BottomUp]

function ranked(suit: Suit, mode: PlayMode): string[] {
    return Pack.cards
        .filter((card) => card.suit === suit)
        .toSorted((a, b) => strength(b.id, mode) - strength(a.id, mode))
        .map((card) => card.rank)
}

describe('the pack', () => {
    it('has 36 cards, 9 in each suit', () => {
        expect(Pack.cards).toHaveLength(36)
        for (const suit of Suits) {
            expect(Pack.cards.filter((card) => card.suit === suit)).toHaveLength(9)
        }
    })

    it.each(Modes)('is worth 157 points with the last trick, played %s', (mode) => {
        const cardIds = Pack.cards.map((card) => card.id)
        expect(pointsOf(cardIds, { mode }) + LastTrickPoints).toBe(HandPoints)
    })
})

describe('the turned card', () => {
    it('makes its suit trumps, except an Ace or a 6', () => {
        expect(modeTurnedBy('ravens-9')).toBe(Suit.Ravens)
        expect(modeTurnedBy('hearts-K')).toBe(Suit.Hearts)
        expect(modeTurnedBy('stars-A')).toBe(Direction.TopDown)
        expect(modeTurnedBy('lizards-6')).toBe(Direction.BottomUp)
    })
})

describe('ranking', () => {
    it('puts the Jack and 9 on top in trumps only', () => {
        expect(ranked(Suit.Hearts, Suit.Hearts)).toEqual([
            'J',
            '9',
            'A',
            'K',
            'Q',
            '10',
            '8',
            '7',
            '6'
        ])
        const plain = ['A', 'K', 'Q', 'J', '10', '9', '8', '7', '6']
        expect(ranked(Suit.Stars, Suit.Hearts)).toEqual(plain)
        expect(ranked(Suit.Stars, Direction.TopDown)).toEqual(plain)
        expect(ranked(Suit.Stars, Direction.BottomUp)).toEqual(plain.toReversed())
    })
})

describe('card points', () => {
    it('counts the Jack 20 and the 9 14 in trumps', () => {
        expect(cardPoints('hearts-J', Suit.Hearts)).toBe(20)
        expect(cardPoints('hearts-9', Suit.Hearts)).toBe(14)
        expect(cardPoints('stars-J', Suit.Hearts)).toBe(2)
        expect(cardPoints('stars-9', Suit.Hearts)).toBe(0)
        expect(cardPoints('stars-8', Suit.Hearts)).toBe(0)
    })

    it('counts 8s without trumps, and turns Ace and 6 round bottom-up', () => {
        expect(cardPoints('stars-8', Direction.TopDown)).toBe(8)
        expect(cardPoints('stars-8', Direction.BottomUp)).toBe(8)
        expect(cardPoints('stars-A', Direction.TopDown)).toBe(11)
        expect(cardPoints('stars-6', Direction.TopDown)).toBe(0)
        expect(cardPoints('stars-A', Direction.BottomUp)).toBe(0)
        expect(cardPoints('stars-6', Direction.BottomUp)).toBe(11)
    })
})
