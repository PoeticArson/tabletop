import { describe, expect, it } from 'vitest'
import { Direction, Suit, type PlayMode } from '../components/cards.js'
import { legalPlays, trickWinner } from './tricks.js'

const Players = ['a', 'b', 'c']

function plays(...cardIds: string[]) {
    return cardIds.map((cardId, index) => ({ playerId: Players[index] ?? '', cardId }))
}

function legal(hand: string[], trick: string[], mode: PlayMode) {
    return legalPlays(hand, plays(...trick), mode).toSorted()
}

describe('following suit', () => {
    it('lets the leader play anything', () => {
        const hand = ['hearts-6', 'stars-A']
        expect(legal(hand, [], Suit.Stars)).toEqual(hand)
    })

    it('makes a player follow or trump', () => {
        expect(
            legal(['hearts-6', 'hearts-K', 'stars-7', 'ravens-A'], ['hearts-10'], Suit.Stars)
        ).toEqual(['hearts-6', 'hearts-K', 'stars-7'])
    })

    it('lets a player without the suit play anything', () => {
        const hand = ['ravens-A', 'stars-7']
        expect(legal(hand, ['hearts-10'], Suit.Stars)).toEqual(hand)
        expect(legal(hand, ['hearts-10'], Direction.TopDown)).toEqual(hand)
    })

    it('knows no trumping without trumps', () => {
        expect(legal(['hearts-6', 'stars-7'], ['hearts-10'], Direction.BottomUp)).toEqual([
            'hearts-6'
        ])
    })
})

describe('undertrumping', () => {
    it('is forbidden, whether or not the player can follow', () => {
        const trick = ['hearts-10', 'stars-A']
        expect(legal(['hearts-6', 'stars-9', 'stars-K'], trick, Suit.Stars)).toEqual([
            'hearts-6',
            'stars-9'
        ])
        expect(legal(['ravens-6', 'stars-9', 'stars-K'], trick, Suit.Stars)).toEqual([
            'ravens-6',
            'stars-9'
        ])
        expect(legal(['ravens-6', 'stars-K'], trick, Suit.Stars)).toEqual(['ravens-6'])
    })

    it('is allowed to a hand of nothing but trumps', () => {
        const hand = ['stars-6', 'stars-K']
        expect(legal(hand, ['hearts-10', 'stars-A'], Suit.Stars)).toEqual(hand)
    })

    it('does not limit following a trump lead', () => {
        expect(legal(['ravens-6', 'stars-6', 'stars-K'], ['stars-A'], Suit.Stars)).toEqual([
            'stars-6',
            'stars-K'
        ])
    })
})

describe('the Jack of trumps', () => {
    it('need not follow a trump lead', () => {
        const hand = ['ravens-6', 'stars-J']
        expect(legal(hand, ['stars-A'], Suit.Stars)).toEqual(hand)
    })

    it('does not excuse other trumps', () => {
        expect(legal(['ravens-6', 'stars-7', 'stars-J'], ['stars-A'], Suit.Stars)).toEqual([
            'stars-7',
            'stars-J'
        ])
    })

    it('must follow like any card without trumps', () => {
        expect(legal(['ravens-6', 'stars-J'], ['stars-A'], Direction.TopDown)).toEqual(['stars-J'])
    })
})

describe('winning a trick', () => {
    it.each<[string, string[], PlayMode, string]>([
        ['the highest of the suit led', ['hearts-10', 'hearts-K', 'ravens-A'], Suit.Stars, 'b'],
        ['a trump over the suit led', ['hearts-A', 'stars-6', 'hearts-K'], Suit.Stars, 'b'],
        ['the higher trump', ['hearts-A', 'stars-A', 'stars-9'], Suit.Stars, 'c'],
        ['the leader when nobody follows', ['hearts-6', 'ravens-A', 'stars-A'], Suit.Lizards, 'a'],
        ['the lowest bottom-up', ['hearts-10', 'hearts-6', 'ravens-6'], Direction.BottomUp, 'b']
    ])('goes to %s', (_, trick, mode, winner) => {
        expect(trickWinner(plays(...trick), mode)).toBe(winner)
    })
})

describe('a revalued card', () => {
    const lowest = (cardId: string) => ({ cardId, highest: false })
    const highest = (cardId: string) => ({ cardId, highest: true })

    it('beats its whole suit, or loses to all of it', () => {
        const trick = plays('hearts-A', 'hearts-8', 'hearts-6')
        expect(trickWinner(trick, Suit.Stars, highest('hearts-8'))).toBe('b')
        expect(trickWinner(trick, Suit.Hearts, highest('hearts-6'))).toBe('c')
        expect(trickWinner(trick, Direction.BottomUp, lowest('hearts-6'))).toBe('b')
    })

    it('still trumps another suit as the lowest trump, which every other trump beats', () => {
        const revalued = lowest('stars-J')
        const hand = ['stars-J', 'stars-6', 'hearts-6']
        expect(legalPlays(hand, plays('hearts-A'), Suit.Stars, revalued)).toEqual(hand)
        expect(legalPlays(hand, plays('hearts-A', 'stars-7'), Suit.Stars, revalued)).toEqual([
            'hearts-6'
        ])
        expect(trickWinner(plays('hearts-A', 'stars-J', 'stars-6'), Suit.Stars, revalued)).toBe('c')
    })
})
