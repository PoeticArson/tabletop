import { describe, expect, it } from 'vitest'
import { Suit } from './cards.js'
import {
    BidColour,
    BidLadder,
    bidValue,
    Contract,
    Contracts,
    isWellFormedBid,
    trumpsAllowed
} from './contracts.js'

describe('the Stockholm bid table', () => {
    it('lists the contracts in rising rank', () => {
        const ranks = Contracts.map((definition) => definition.rank)
        expect(ranks).toEqual([...ranks].sort((a, b) => a - b))
        expect(Contracts.map((definition) => definition.contract)).toEqual([
            Contract.Begar,
            Contract.SevenSpel,
            Contract.EightSpel,
            Contract.Solo6,
            Contract.NineSpel,
            Contract.Solo7,
            Contract.Solo8,
            Contract.Vira,
            Contract.SoloPetiteMisar,
            Contract.Solo9,
            Contract.SoloGrandeMisar,
            Contract.Solo10,
            Contract.SoloPetiteMisarOuverte,
            Contract.SoloPetiteMisarOuverteRoyale,
            Contract.Solo11,
            Contract.SoloGrandeMisarOuverte,
            Contract.SoloGrandeMisarOuverteRoyale,
            Contract.Solo12,
            Contract.SoloVira
        ])
    })

    it('ranks a bid in colour over it plain, and in Preference over both, below the next', () => {
        const values = BidLadder.map(bidValue)
        expect(values).toEqual([...values].sort((a, b) => a - b))
        expect(new Set(values).size).toBe(values.length)
        expect(BidLadder.slice(0, 4)).toEqual([
            { contract: Contract.Begar, colour: BidColour.Plain },
            { contract: Contract.Begar, colour: BidColour.Colour },
            { contract: Contract.Begar, colour: BidColour.Preference },
            { contract: Contract.SevenSpel, colour: BidColour.Plain }
        ])
    })

    it('bids misär without a colour and suit contracts with one', () => {
        expect(isWellFormedBid({ contract: Contract.SoloGrandeMisar })).toBe(true)
        expect(
            isWellFormedBid({ contract: Contract.SoloGrandeMisar, colour: BidColour.Plain })
        ).toBe(false)
        expect(isWellFormedBid({ contract: Contract.Solo9 })).toBe(false)
    })
})

describe('trumps a bid allows', () => {
    it('in colour, Preference or Second Preference; in Preference, Preference', () => {
        expect(trumpsAllowed(BidColour.Plain, Suit.Hearts)).toHaveLength(4)
        expect(trumpsAllowed(BidColour.Colour, Suit.Hearts)).toEqual([Suit.Hearts, Suit.Diamonds])
        expect(trumpsAllowed(BidColour.Preference, Suit.Hearts)).toEqual([Suit.Hearts])
    })
})
