import { describe, expect, it } from 'vitest'
import { ActionType, BidColour, Contract, Suit } from '@tabletop/vira'
import {
    cards,
    forehandDeclares,
    seats,
    stackDeal,
    startTestGame,
    suitedDeal,
    type TestSession
} from '@tabletop/vira/testing'
import { actionLine, handContextsAt, type Names } from './actionDescription.js'

const names: Names = {
    name: (playerId) => ({ p0: 'Anna', p1: 'Björn', p2: 'Cecilia' })[playerId] ?? playerId
}

// Each action's history line, in order.
function lines(session: TestSession): string[] {
    const hands = handContextsAt(session.actions)
    return session.actions.flatMap((action, index) => {
        const line = actionLine(action, names, hands[index])
        return line === undefined ? [] : [line.text]
    })
}

function winAuction(session: TestSession, bid: object) {
    const forehand = session.activePlayerId()
    session.act(forehand, ActionType.Bid, { bid })
    session.act(session.activePlayerId(), ActionType.Pass)
    session.act(session.activePlayerId(), ActionType.Pass)
    return forehand
}

describe('the history of the second-pass contracts', () => {
    it('says whether a won solo was kept or upgraded', () => {
        const kept = startTestGame()
        suitedDeal(kept)
        const forehand = winAuction(kept, { contract: Contract.Solo7, colour: BidColour.Plain })
        kept.act(forehand, ActionType.Upgrade, {
            bid: { contract: Contract.Solo7, colour: BidColour.Plain }
        })
        expect(lines(kept)).toContain(`${names.name(forehand)} kept Solo 7`)

        const upgraded = startTestGame()
        suitedDeal(upgraded)
        winAuction(upgraded, { contract: Contract.Solo7, colour: BidColour.Plain })
        upgraded.act(forehand, ActionType.Upgrade, {
            bid: { contract: Contract.Solo9, colour: BidColour.Preference }
        })
        expect(lines(upgraded)).toEqual(
            expect.arrayContaining([
                `${names.name(forehand)} upgraded to Solo 9 in Preference`,
                'Hearts are trumps, as bid in Preference'
            ])
        )
    })

    it('names the cards turned up, trumps named as turned, and the price of turning again', () => {
        const session = startTestGame()
        const all = ['A', 'K', 'Q', 'J', '10', '9', '8', '7', '6', '5', '4', '3', '2']
        stackDeal(
            session,
            [
                [...cards(Suit.Hearts, ...all.slice(0, 12)), ...cards(Suit.Clubs, '2')],
                cards(Suit.Spades, ...all),
                cards(Suit.Diamonds, ...all)
            ],
            [...cards(Suit.Hearts, '2'), ...cards(Suit.Clubs, ...all.slice(0, 12))]
        )
        const [forehand = ''] = seats(session)
        forehandDeclares(session, { contract: Contract.Turne6 })
        session.act(forehand, ActionType.Exchange, { cardIds: cards(Suit.Clubs, '2') })
        session.act(forehand, ActionType.TurnAgain)
        expect(lines(session)).toEqual(
            expect.arrayContaining([
                '2♥ turned up for trumps',
                'Hearts are trumps, as turned',
                `${names.name(forehand)} paid 1 pinne to each opponent to turn again`,
                'A♣ turned up for trumps',
                'Clubs are trumps, as turned'
            ])
        )
    })
})
