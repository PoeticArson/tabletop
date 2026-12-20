import { describe, expect, it } from 'vitest'
import { Suit } from '@tabletop/vira'
import { sortHand } from './handOrder.js'

const Hand = ['hearts-2', 'spades-A', 'clubs-10', 'hearts-K', 'diamonds-3', 'spades-4']

describe('sortHand', () => {
    it('groups the suits, black and red in turn, each from low to high', () => {
        expect(sortHand(Hand, undefined, false)).toEqual([
            'spades-4',
            'spades-A',
            'hearts-2',
            'hearts-K',
            'clubs-10',
            'diamonds-3'
        ])
    })

    it('puts the trumps last, and runs high to low when asked', () => {
        expect(sortHand(Hand, Suit.Spades, true)).toEqual([
            'hearts-K',
            'hearts-2',
            'clubs-10',
            'diamonds-3',
            'spades-A',
            'spades-4'
        ])
    })
})
