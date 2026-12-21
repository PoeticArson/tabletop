import * as Type from 'typebox'
import { assert, assertExists } from '@tabletop/common'
import { bidValue, ContractBid, isWellFormedBid } from '../components/contracts.js'

export type HighBid = Type.Static<typeof HighBid>
export const HighBid = Type.Object({
    playerId: Type.String(),
    bid: ContractBid
})

export type Auction = Type.Static<typeof Auction>
export const Auction = Type.Object({
    // Whose turn it is to bid or pass.
    bidderId: Type.String(),
    passedIds: Type.Array(Type.String()),
    high: Type.Optional(HighBid)
})

export function newAuction(forehandId: string): Auction {
    return { bidderId: forehandId, passedIds: [] }
}

// `seats` lists the players from Forehand clockwise, which is also their precedence for equal
// bids; `ladder` the bids the game offers, lowest first.
export class AuctionRules {
    constructor(
        private readonly auction: Auction,
        private readonly seats: readonly string[],
        private readonly ladder: readonly ContractBid[]
    ) {}

    isOver(): boolean {
        return this.auction.passedIds.length === this.seats.length - 1
    }

    // Pagat: a bid must be higher than the last, unless the bidder comes before its bidder in
    // precedence, who may hold it.
    canBid(playerId: string, bid: ContractBid): boolean {
        if (this.isOver() || playerId !== this.auction.bidderId || !isWellFormedBid(bid)) {
            return false
        }
        if (!this.ladder.some((offered) => bidValue(offered) === bidValue(bid))) {
            return false
        }
        const high = this.auction.high
        if (high === undefined) {
            return true
        }
        const value = bidValue(bid)
        const highValue = bidValue(high.bid)
        return value > highValue || (value === highValue && this.precedes(playerId, high.playerId))
    }

    biddable(playerId: string): ContractBid[] {
        return this.ladder.filter((bid) => this.canBid(playerId, bid))
    }

    // Pagat: Forehand opens and may not pass.
    canPass(playerId: string): boolean {
        return (
            !this.isOver() && playerId === this.auction.bidderId && this.auction.high !== undefined
        )
    }

    bid(playerId: string, bid: ContractBid) {
        assert(this.canBid(playerId, bid), `${playerId} may not bid ${bid.contract}`)
        this.auction.high = { playerId, bid }
        this.passTurn()
    }

    pass(playerId: string) {
        assert(this.canPass(playerId), `${playerId} may not pass`)
        this.auction.passedIds.push(playerId)
        if (!this.isOver()) {
            this.passTurn()
        }
    }

    winner(): HighBid {
        assert(this.isOver(), 'The auction is not over')
        const high = this.auction.high
        assertExists(high, 'Forehand always bids')
        return high
    }

    private passTurn() {
        const start = this.seats.indexOf(this.auction.bidderId)
        for (let step = 1; step <= this.seats.length; step++) {
            const next = this.seats[(start + step) % this.seats.length]
            assertExists(next, 'Every seat has a player')
            if (!this.auction.passedIds.includes(next)) {
                this.auction.bidderId = next
                return
            }
        }
    }

    private precedes(playerId: string, otherId: string): boolean {
        return this.seats.indexOf(playerId) < this.seats.indexOf(otherId)
    }
}
