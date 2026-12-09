import { describe, expect, it } from 'vitest'
import { Suit } from '../components/cards.js'
import { legalPlays, trickWinner, trumpSetBy, type TrickPlay } from './tricks.js'

function trick(...cardIds: string[]): TrickPlay[] {
    return cardIds.map((cardId, index) => ({ playerId: `p${index}`, cardId }))
}

describe('which cards may be played', () => {
    it('lets the leader play anything', () => {
        expect(legalPlays(['acorns-A', 'roses-6'], [], undefined)).toEqual(['acorns-A', 'roses-6'])
    })

    it('makes a player follow suit while there is no trump', () => {
        expect(legalPlays(['acorns-6', 'roses-A'], trick('acorns-A'), undefined)).toEqual([
            'acorns-6'
        ])
    })

    it('lets a player without the suit led play anything', () => {
        expect(legalPlays(['roses-A', 'bells-6'], trick('acorns-A'), Suit.Bells)).toEqual([
            'roses-A',
            'bells-6'
        ])
    })

    it('lets a player who can follow trump instead, but only higher than the trumps in the trick', () => {
        const hand = ['acorns-6', 'bells-7', 'bells-A']
        expect(legalPlays(hand, trick('acorns-A'), Suit.Bells)).toEqual(hand)
        expect(legalPlays(hand, trick('acorns-A', 'bells-K'), Suit.Bells)).toEqual([
            'acorns-6',
            'bells-A'
        ])
    })

    it('lets a player without the suit led undertrump', () => {
        const hand = ['bells-7', 'roses-6']
        expect(legalPlays(hand, trick('acorns-A', 'bells-K'), Suit.Bells)).toEqual(hand)
    })

    it('makes a player follow a trump lead', () => {
        expect(legalPlays(['bells-7', 'bells-U', 'roses-6'], trick('bells-A'), Suit.Bells)).toEqual(
            ['bells-7', 'bells-U']
        )
    })

    it('never forces the Puur', () => {
        expect(legalPlays(['bells-U', 'roses-6'], trick('bells-A'), Suit.Bells)).toEqual([
            'bells-U',
            'roses-6'
        ])
    })
})

describe('setting the trump', () => {
    it('is done by the first card played to a suit it does not follow', () => {
        expect(trumpSetBy([], 'acorns-A', undefined)).toBeUndefined()
        expect(trumpSetBy(trick('acorns-A'), 'acorns-6', undefined)).toBeUndefined()
        expect(trumpSetBy(trick('acorns-A'), 'roses-6', undefined)).toBe(Suit.Roses)
        expect(trumpSetBy(trick('acorns-A'), 'roses-6', Suit.Bells)).toBeUndefined()
    })
})

describe('who wins a trick', () => {
    it('is the highest card of the suit led without a trump', () => {
        expect(trickWinner(trick('acorns-K', 'acorns-A', 'roses-A'), undefined)).toBe('p1')
    })

    it('is the highest trump', () => {
        expect(trickWinner(trick('acorns-A', 'bells-6', 'acorns-K'), Suit.Bells)).toBe('p1')
        expect(trickWinner(trick('acorns-A', 'bells-A', 'bells-9'), Suit.Bells)).toBe('p2')
        expect(trickWinner(trick('bells-A', 'bells-U', 'bells-9'), Suit.Bells)).toBe('p1')
    })
})
