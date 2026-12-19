import { describe, expect, it } from 'vitest'
import { Suit } from '../components/cards.js'
import { BidColour, Contract } from '../components/contracts.js'
import { isEndHand } from '../actions/endHand.js'
import { isExchange } from '../actions/exchange.js'
import {
    cards,
    forehandDeclares,
    opponentsKeepTheirCards,
    playOut,
    seats,
    stackDeal,
    startTestGame,
    suitedDeal,
    type TestSession
} from '../util/testHelper.js'
import { ActionType } from './actions.js'
import { MachineState } from './states.js'

// In `suitedDeal` Forehand holds the hearts, Middlehand the spades, the dealer the diamonds and
// the stock the clubs; the Preference card is the 2 of hearts, so hearts are Preference, diamonds
// Second Preference, clubs and spades Common.
function suitedGame() {
    const session = startTestGame()
    suitedDeal(session)
    const [forehand = '', middle = '', dealer = ''] = seats(session)
    return { session, forehand, middle, dealer }
}

function lastHandResult(session: TestSession) {
    const action = session.actions.findLast(isEndHand)
    return action?.metadata
}

describe('a hand of begär', () => {
    it('names trumps, exchanges, plays, and lets the opponents exchange in turn', () => {
        const { session, forehand, middle, dealer } = suitedGame()
        forehandDeclares(session, { contract: Contract.Begar, colour: BidColour.Plain })
        expect(session.state.machineState).toBe(MachineState.NamingTrump)
        session.act(forehand, ActionType.NameTrump, { suit: Suit.Hearts })

        expect(session.state.machineState).toBe(MachineState.Exchanging)
        const [exchange] = session.act(forehand, ActionType.Exchange, {
            cardIds: cards(Suit.Hearts, '2', '3', '4')
        })
        expect(isExchange(exchange) && exchange.metadata?.drawn).toEqual(
            cards(Suit.Clubs, 'A', 'K', 'Q')
        )
        expect(session.state.stockCount).toBe(10)

        expect(session.state.machineState).toBe(MachineState.Deciding)
        expect(session.validActions(forehand)).toEqual(
            expect.arrayContaining([ActionType.Stand, ActionType.Surrender, ActionType.Exchange])
        )
        session.act(forehand, ActionType.Stand)

        expect(session.state.machineState).toBe(MachineState.OpponentsExchanging)
        expect(session.activePlayerId()).toBe(middle)
        session.act(middle, ActionType.Exchange, { cardIds: cards(Suit.Spades, '2') })
        expect(session.activePlayerId()).toBe(dealer)
        session.act(dealer, ActionType.Exchange, { cardIds: [] })

        expect(session.state.machineState).toBe(MachineState.Playing)
        expect(session.activePlayerId()).toBe(forehand)
        playOut(session)

        const result = lastHandResult(session)
        expect(result?.record.settlement).toEqual({
            outcome: 'won',
            poolBetar: 1,
            pinnarPerOpponent: 1
        })
        // The hand stops at the sixth trick, which settles it.
        expect(result?.record.declarerTricks).toBe(6)
        expect(result?.unusedStock).toHaveLength(9)
        // Each paid a bet into the pool to start: 3 betar.
        expect(session.balance(forehand)).toBe(-8 + 8 + 2)
        expect(session.balance(middle)).toBe(-9)
        expect(session.balance(dealer)).toBe(-9)
        expect(session.state.pool).toBe(2)
        expect(session.state.machineState).toBe(MachineState.Bidding)
    })

    it('surrenders after exchanging for a simple loss at the rate of the trumps named', () => {
        const { session, forehand, middle } = suitedGame()
        forehandDeclares(session, { contract: Contract.Begar, colour: BidColour.Plain })
        session.act(forehand, ActionType.NameTrump, { suit: Suit.Hearts })
        session.act(forehand, ActionType.Exchange, { cardIds: [] })
        session.act(forehand, ActionType.Surrender)

        expect(lastHandResult(session)?.record.settlement).toEqual({
            outcome: 'simple',
            poolBetar: -1,
            pinnarPerOpponent: -1
        })
        expect(session.balance(forehand)).toBe(-8 - 8 - 2)
        expect(session.balance(middle)).toBe(-8 + 1)
        expect(session.state.pool).toBe(4)
    })

    it('pays the opponents for omköp, and a win after it takes nothing from the pool', () => {
        const { session, forehand, middle, dealer } = suitedGame()
        forehandDeclares(session, { contract: Contract.NineSpel, colour: BidColour.Plain })
        session.act(forehand, ActionType.NameTrump, { suit: Suit.Clubs })
        session.act(forehand, ActionType.Exchange, { cardIds: [] })

        const [omkop] = session.act(forehand, ActionType.Exchange, {
            cardIds: cards(Suit.Hearts, '2', '3', '4', '5', '6')
        })
        expect(isExchange(omkop) && omkop.metadata?.omkopPinnar).toBe(1)
        expect(session.balance(forehand)).toBe(-8 - 2)
        expect(session.balance(middle)).toBe(-8 + 1)
        expect(session.validActions(forehand)).not.toContain(ActionType.Exchange)

        session.act(forehand, ActionType.Stand)
        opponentsKeepTheirCards(session)
        playOut(session)

        const record = lastHandResult(session)?.record
        expect(record?.secondExchange).toBe(true)
        expect(record?.settlement).toEqual({ outcome: 'won', poolBetar: 0, pinnarPerOpponent: 1 })
        expect(record?.changes).toEqual([
            { playerId: forehand, pinnar: 0 },
            { playerId: middle, pinnar: 0 },
            { playerId: dealer, pinnar: 0 }
        ])
        expect(session.state.pool).toBe(3)
    })

    it('needs at least one card for omköp', () => {
        const { session, forehand } = suitedGame()
        forehandDeclares(session, { contract: Contract.Begar, colour: BidColour.Plain })
        session.act(forehand, ActionType.NameTrump, { suit: Suit.Hearts })
        session.act(forehand, ActionType.Exchange, { cardIds: [] })
        expect(() => session.act(forehand, ActionType.Exchange, { cardIds: [] })).toThrow()
    })

    it('holds the declarer to the colour bid', () => {
        const { session, forehand } = suitedGame()
        forehandDeclares(session, { contract: Contract.Begar, colour: BidColour.Colour })
        expect(() => session.act(forehand, ActionType.NameTrump, { suit: Suit.Clubs })).toThrow()
        session.act(forehand, ActionType.NameTrump, { suit: Suit.Diamonds })
        expect(session.state.trump).toBe(Suit.Diamonds)
    })
})

describe('a hand of vira', () => {
    it('takes the whole stock, discards 13, names trumps, and plays without an exchange', () => {
        const { session, forehand, middle } = suitedGame()
        forehandDeclares(session, { contract: Contract.Vira, colour: BidColour.Plain })
        expect(session.state.machineState).toBe(MachineState.Discarding)
        expect(session.hand(forehand)).toHaveLength(26)
        expect(session.state.stockCount).toBe(0)

        session.act(forehand, ActionType.Discard, {
            cardIds: cards(
                Suit.Clubs,
                'A',
                'K',
                'Q',
                'J',
                '10',
                '9',
                '8',
                '7',
                '6',
                '5',
                '4',
                '3',
                '2'
            )
        })
        expect(session.state.machineState).toBe(MachineState.NamingTrump)
        session.act(forehand, ActionType.NameTrump, { suit: Suit.Hearts })
        expect(session.validActions(forehand)).toEqual(
            expect.arrayContaining([ActionType.Stand, ActionType.Surrender])
        )
        expect(session.validActions(forehand)).not.toContain(ActionType.Exchange)
        session.act(forehand, ActionType.Stand)
        expect(session.state.machineState).toBe(MachineState.Playing)
        playOut(session)

        const record = lastHandResult(session)?.record
        expect(record?.declarerTricks).toBe(13)
        expect(record?.settlement).toEqual({ outcome: 'won', poolBetar: 1, pinnarPerOpponent: 8 })
        expect(session.balance(middle)).toBe(-8 - 8)
    })
})

describe('a solo', () => {
    it('may be surrendered for a codille, paid at the Common rate when bid plain', () => {
        const { session, forehand, middle } = suitedGame()
        forehandDeclares(session, { contract: Contract.Solo9, colour: BidColour.Plain })
        expect(session.validActions(forehand)).toEqual(
            expect.arrayContaining([ActionType.NameTrump, ActionType.Surrender])
        )
        session.act(forehand, ActionType.Surrender)
        expect(lastHandResult(session)?.record.settlement).toEqual({
            outcome: 'codille',
            poolBetar: -2,
            pinnarPerOpponent: -2
        })
        expect(session.balance(middle)).toBe(-8 + 2)
    })

    it('pays a surrender at the Preference rate when bid in Preference', () => {
        const { session, forehand } = suitedGame()
        forehandDeclares(session, { contract: Contract.Solo9, colour: BidColour.Preference })
        session.act(forehand, ActionType.Surrender)
        expect(lastHandResult(session)?.record.settlement.pinnarPerOpponent).toBe(-8)
    })

    it('lets only the opponents exchange, and the declarer surrender on their turn in play', () => {
        const { session, forehand, middle } = suitedGame()
        forehandDeclares(session, { contract: Contract.Solo6, colour: BidColour.Plain })
        session.act(forehand, ActionType.NameTrump, { suit: Suit.Hearts })
        expect(session.state.machineState).toBe(MachineState.OpponentsExchanging)
        expect(session.activePlayerId()).toBe(middle)
        session.act(middle, ActionType.Exchange, { cardIds: cards(Suit.Spades, '2', '3') })
        opponentsKeepTheirCards(session)
        expect(session.validActions(forehand)).toEqual([ActionType.PlayCard, ActionType.Surrender])
        session.act(forehand, ActionType.PlayCard, { cardId: 'hearts-A' })
        expect(session.validActions(middle)).toEqual([ActionType.PlayCard])
    })
})

describe('a solo misär', () => {
    it('in petite ouverte royale discards one, lays the hand open, then the opponents exchange', () => {
        const { session, forehand, middle } = suitedGame()
        forehandDeclares(session, { contract: Contract.SoloPetiteMisarOuverteRoyale })
        expect(session.state.machineState).toBe(MachineState.Discarding)
        session.act(forehand, ActionType.Discard, { cardIds: cards(Suit.Hearts, 'A') })
        expect(session.state.shownHandId).toBe(forehand)
        expect(session.state.machineState).toBe(MachineState.OpponentsExchanging)
        expect(session.activePlayerId()).toBe(middle)
        opponentsKeepTheirCards(session)
        playOut(session)

        // Forehand leads hearts that nobody else can follow: two tricks make a codille.
        const record = lastHandResult(session)?.record
        expect(record?.declarerTricks).toBe(2)
        expect(record?.settlement).toEqual({
            outcome: 'codille',
            poolBetar: -2,
            pinnarPerOpponent: -16
        })
    })

    it('in grande ouverte lays the hand open after the opponents exchange', () => {
        const { session, forehand } = suitedGame()
        forehandDeclares(session, { contract: Contract.SoloGrandeMisarOuverte })
        expect(session.state.machineState).toBe(MachineState.OpponentsExchanging)
        expect(session.state.shownHandId).toBeUndefined()
        opponentsKeepTheirCards(session)
        expect(session.state.shownHandId).toBe(forehand)
        expect(session.state.machineState).toBe(MachineState.Playing)
    })

    it('in grande ouverte royale lets the opponents consult', () => {
        const { session, middle, dealer } = suitedGame()
        forehandDeclares(session, { contract: Contract.SoloGrandeMisarOuverteRoyale })
        expect(session.state.consultingIds).toEqual([middle, dealer])
    })

    it('ends a petite misär when the declarer has played their twelfth card', () => {
        const session = startTestGame()
        stackDeal(
            session,
            [
                [
                    ...cards(Suit.Hearts, '2', '3', '4', '5', '6', '7', '8'),
                    ...cards(Suit.Spades, '2', '3', '4', '5', '6', '7')
                ],
                [
                    ...cards(Suit.Hearts, '9', '10', 'J', 'Q', 'K', 'A'),
                    ...cards(Suit.Spades, '8', '9', '10', 'J', 'Q', 'K', 'A')
                ],
                cards(
                    Suit.Diamonds,
                    'A',
                    'K',
                    'Q',
                    'J',
                    '10',
                    '9',
                    '8',
                    '7',
                    '6',
                    '5',
                    '4',
                    '3',
                    '2'
                )
            ],
            cards(Suit.Clubs, 'A', 'K', 'Q', 'J', '10', '9', '8', '7', '6', '5', '4', '3', '2')
        )
        const [forehand = '', middle = ''] = seats(session)
        forehandDeclares(session, { contract: Contract.SoloPetiteMisar })
        session.act(forehand, ActionType.Discard, { cardIds: cards(Suit.Hearts, '8') })
        opponentsKeepTheirCards(session)
        playOut(session)

        const record = lastHandResult(session)?.record
        expect(record?.declarerTricks).toBe(0)
        expect(record?.settlement).toEqual({ outcome: 'won', poolBetar: 1, pinnarPerOpponent: 2 })
        const plays = session.actions.filter((action) => action.type === ActionType.PlayCard)
        expect(plays).toHaveLength(36)
        expect(session.hand(middle)).toHaveLength(13)
    })
})

describe('the pool', () => {
    it('is topped up by everyone when it cannot pay a winner', () => {
        const { session, forehand, middle } = suitedGame()
        session.edit((state) => {
            state.pool = 0
        })
        forehandDeclares(session, { contract: Contract.Vira, colour: BidColour.Plain })
        session.act(forehand, ActionType.Discard, {
            cardIds: cards(
                Suit.Clubs,
                'A',
                'K',
                'Q',
                'J',
                '10',
                '9',
                '8',
                '7',
                '6',
                '5',
                '4',
                '3',
                '2'
            )
        })
        session.act(forehand, ActionType.NameTrump, { suit: Suit.Hearts })
        session.act(forehand, ActionType.Stand)
        playOut(session)
        const record = lastHandResult(session)?.record
        expect(record?.antes).toBe(1)
        expect(session.state.pool).toBe(2)
        expect(session.balance(forehand)).toBe(-8 - 8 + 8 + 16)
        expect(session.balance(middle)).toBe(-8 - 8 - 8)
    })
})
