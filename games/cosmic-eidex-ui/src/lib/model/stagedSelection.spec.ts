import { describe, expect, it } from 'vitest'
import { pickedCardOf, pickOneOfTwo, secondCardOf } from './stagedSelection.js'

describe('picking a card for each of two players', () => {
    const picks = (...cardIds: string[]) => {
        const selection = cardIds.reduce(pickOneOfTwo, {})
        return [pickedCardOf(selection), secondCardOf(selection)]
    }

    it('takes them in order, and a third press replaces the second', () => {
        expect(picks('a', 'b')).toEqual(['a', 'b'])
        expect(picks('a', 'b', 'c')).toEqual(['a', 'c'])
    })

    it('lets a card go when it is picked again', () => {
        expect(picks('a', 'b', 'b')).toEqual(['a', undefined])
        expect(picks('a', 'b', 'a')).toEqual([undefined, undefined])
    })
})
