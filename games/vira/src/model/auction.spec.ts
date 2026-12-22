import { describe, expect, it } from 'vitest'
import { BidColour, BidLadder, Contract, type ContractBid } from '../components/contracts.js'
import { AuctionRules, newAuction } from './auction.js'

const Seats = ['fore', 'middle', 'dealer']
const begar: ContractBid = { contract: Contract.Begar, colour: BidColour.Plain }
const sevenSpel: ContractBid = { contract: Contract.SevenSpel, colour: BidColour.Plain }
const begarInColour: ContractBid = { contract: Contract.Begar, colour: BidColour.Colour }

function auction() {
    const state = newAuction('fore')
    return { state, rules: new AuctionRules(state, Seats, BidLadder) }
}

describe('the auction', () => {
    it('makes Forehand open', () => {
        const { rules } = auction()
        expect(rules.canPass('fore')).toBe(false)
        expect(rules.canBid('fore', begar)).toBe(true)
        expect(rules.canBid('middle', begar)).toBe(false)
    })

    it('lets a player hold an equal bid only over a later seat', () => {
        const { state, rules } = auction()
        rules.bid('fore', begar)
        expect(rules.canBid('middle', begar)).toBe(false)
        expect(rules.canBid('middle', begarInColour)).toBe(true)
        rules.bid('middle', begarInColour)
        rules.pass('dealer', () => 0)
        expect(state.bidderId).toBe('fore')
        expect(rules.canBid('fore', begarInColour)).toBe(true)
        rules.bid('fore', begarInColour)
        expect(state.bidderId).toBe('middle')
        expect(rules.canBid('middle', begarInColour)).toBe(false)
    })

    it('allows jump bids', () => {
        const { rules } = auction()
        rules.bid('fore', begar)
        expect(
            rules.canBid('middle', { contract: Contract.SoloVira, colour: BidColour.Plain })
        ).toBe(true)
    })

    it('ends when two have passed, the third declaring the last bid', () => {
        const { rules } = auction()
        rules.bid('fore', begar)
        rules.bid('middle', sevenSpel)
        rules.pass('dealer', () => 0)
        expect(rules.isOver()).toBe(false)
        rules.pass('fore', () => 0)
        expect(rules.isOver()).toBe(true)
        expect(rules.winner()).toEqual({ playerId: 'middle', bid: sevenSpel })
    })

    it('skips a player who has passed', () => {
        const { state, rules } = auction()
        rules.bid('fore', begar)
        rules.pass('middle', () => 0)
        rules.bid('dealer', sevenSpel)
        expect(state.bidderId).toBe('fore')
    })
})
