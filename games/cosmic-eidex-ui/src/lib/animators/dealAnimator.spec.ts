import { describe, expect, it } from 'vitest'
import { dealOrder } from './dealAnimator.js'

describe('dealOrder', () => {
    it('gives three packets each, from the dealer’s left', () => {
        expect(dealOrder(['a', 'b', 'c'], 'b')).toEqual([
            ...['c', 'a', 'b'],
            ...['c', 'a', 'b'],
            ...['c', 'a', 'b']
        ])
    })
})
