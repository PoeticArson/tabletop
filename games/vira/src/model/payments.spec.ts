import { describe, expect, it } from 'vitest'
import { SuitCategory } from '../components/cards.js'
import { Contract, definitionOf } from '../components/contracts.js'
import {
    isOutcomeSettled,
    Outcome,
    outcomeOf,
    poolShares,
    settle,
    surrenderOutcome
} from './payments.js'

const begar = definitionOf(Contract.Begar)
const solo9 = definitionOf(Contract.Solo9)
const petite = definitionOf(Contract.SoloPetiteMisar)

describe('the outcome', () => {
    it('is won at the number of tricks bid or more', () => {
        expect(outcomeOf(begar, 6)).toBe(Outcome.Won)
        expect(outcomeOf(begar, 10)).toBe(Outcome.Won)
    })

    it('is a simple loss one trick short and codille two or more short', () => {
        expect(outcomeOf(begar, 5)).toBe(Outcome.Simple)
        expect(outcomeOf(begar, 4)).toBe(Outcome.Codille)
    })

    it('in misär is a simple loss at one trick and codille at two', () => {
        expect(outcomeOf(petite, 0)).toBe(Outcome.Won)
        expect(outcomeOf(petite, 1)).toBe(Outcome.Simple)
        expect(outcomeOf(petite, 2)).toBe(Outcome.Codille)
    })
})

describe('when the outcome is settled', () => {
    it('once the declarer has enough tricks', () => {
        expect(isOutcomeSettled(begar, 6, 4)).toBe(true)
        expect(isOutcomeSettled(begar, 5, 4)).toBe(false)
    })

    it('once the declarer can no longer avoid a codille', () => {
        expect(isOutcomeSettled(begar, 1, 3)).toBe(true)
        expect(isOutcomeSettled(begar, 2, 3)).toBe(false)
    })

    it('in misär only at a second trick or the end', () => {
        expect(isOutcomeSettled(petite, 1, 5)).toBe(false)
        expect(isOutcomeSettled(petite, 2, 5)).toBe(true)
        expect(isOutcomeSettled(petite, 0, 0)).toBe(true)
    })
})

describe('settlement', () => {
    it('pays a winner betar from the pool and pinnar by the trumps', () => {
        expect(settle(solo9, Outcome.Won, SuitCategory.Preference, false)).toEqual({
            outcome: Outcome.Won,
            poolBetar: 1,
            pinnarPerOpponent: 8
        })
    })

    it('charges the same pinnar for a simple loss and a codille, and doubles the betar', () => {
        expect(settle(solo9, Outcome.Simple, SuitCategory.Common, false)).toMatchObject({
            poolBetar: -1,
            pinnarPerOpponent: -2
        })
        expect(settle(solo9, Outcome.Codille, SuitCategory.Common, false)).toMatchObject({
            poolBetar: -2,
            pinnarPerOpponent: -2
        })
    })

    it('after omköp, pays nothing from the pool for a win and 3 or 5 betar for a loss', () => {
        expect(settle(begar, Outcome.Won, SuitCategory.Preference, true).poolBetar).toBe(0)
        expect(settle(begar, Outcome.Simple, SuitCategory.Common, true).poolBetar).toBe(-3)
        expect(settle(begar, Outcome.Codille, SuitCategory.Common, true).poolBetar).toBe(-5)
    })

    it('surrenders a solo as codille and an exchanged contract as a simple loss', () => {
        expect(surrenderOutcome(solo9)).toBe(Outcome.Codille)
        expect(surrenderOutcome(petite)).toBe(Outcome.Codille)
        expect(surrenderOutcome(begar)).toBe(Outcome.Simple)
        expect(surrenderOutcome(definitionOf(Contract.Vira))).toBe(Outcome.Simple)
    })
})

describe('sharing the pool', () => {
    it('gives a third each and the odd pinnar to the lowest balance', () => {
        const shares = poolShares(4, [
            { playerId: 'a', balance: 10 },
            { playerId: 'b', balance: -30 },
            { playerId: 'c', balance: -12 }
        ])
        expect(shares).toEqual({ a: 10, b: 12, c: 10 })
    })

    it('shares the odd pinnar among those tied lowest, in turn order', () => {
        const shares = poolShares(4, [
            { playerId: 'a', balance: -5 },
            { playerId: 'b', balance: 9 },
            { playerId: 'c', balance: -5 }
        ])
        expect(shares).toEqual({ a: 11, b: 10, c: 11 })
    })
})
