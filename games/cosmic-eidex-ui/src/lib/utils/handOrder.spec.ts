import { Direction, Suit } from '@tabletop/cosmic-eidex'
import { describe, expect, it } from 'vitest'
import { sortHand } from './handOrder.js'

const hand = ['lizards-J', 'stars-6', 'lizards-A', 'lizards-9', 'stars-A']

describe('sortHand', () => {
    it('puts trumps last, in trump order', () => {
        expect(sortHand(hand, Suit.Lizards, false)).toEqual([
            'stars-6',
            'stars-A',
            'lizards-A',
            'lizards-9',
            'lizards-J'
        ])
    })

    it('turns each suit round, not the suits', () => {
        expect(sortHand(hand, Suit.Lizards, true)).toEqual([
            'stars-A',
            'stars-6',
            'lizards-J',
            'lizards-9',
            'lizards-A'
        ])
    })

    it('keeps the printed order bottom-up', () => {
        const printed = ['lizards-9', 'lizards-J', 'lizards-A', 'stars-6', 'stars-A']
        expect(sortHand(hand, Direction.BottomUp, false)).toEqual(printed)
        expect(sortHand(hand, Direction.TopDown, false)).toEqual(printed)
    })
})
