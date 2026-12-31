import { ActionSource, type GameAction } from '@tabletop/common'
import { ActionType } from '@tabletop/cosmic-eidex'
import { describe, expect, it } from 'vitest'
import { describeExchanges, describePowers, describeSeen, historyEntries } from './history.js'

const Names: Record<string, string> = { a: 'Ana', b: 'Bruno', c: 'Carmen' }
const name = (playerId: string) => Names[playerId] ?? playerId

let count = 0
const action = (playerId: string, type: ActionType, payload: object = {}): GameAction => ({
    id: `action-${count++}`,
    gameId: 'game',
    source: ActionSource.User,
    playerId,
    type,
    ...payload
})

const powers = [
    action('a', ActionType.OfferTrade, { toId: 'b' }),
    action('b', ActionType.RefuseTrade),
    action('a', ActionType.PassPower),
    action('c', ActionType.StealTurnedCard, {
        revealsInfo: true,
        metadata: { victimId: 'b', stolenCardId: 'hearts-K' }
    })
]

describe('powers in the history', () => {
    it('tells what a power did, and leaves out passes and offers', () => {
        expect(historyEntries(powers, true).map((entry) => entry.kind)).toEqual([
            'deal',
            'power',
            'power'
        ])
    })

    it('tells the players who decide next what has happened since the deal', () => {
        const deal = action('c', ActionType.DealHand, {
            source: ActionSource.System,
            revealsInfo: true
        })
        expect(describePowers([...powers, deal, ...powers.slice(3)], name)).toEqual([
            'Carmen stole ',
            { cardId: 'hearts-K' },
            ' from Bruno.'
        ])
    })
})

describe('cards that moved in secret', () => {
    const robbery = { withId: 'b', gave: 'hearts-6', got: 'stars-A', robbed: true as const }

    it('tells the Grave Robber and the player robbed each their side', () => {
        expect(describeExchanges([robbery], name, true)[0]).toBe('You buried ')
        expect(describeExchanges([robbery], name)[0]).toBe('Your buried card is now ')
    })

    it('tells when the Tea Party returned the same card', () => {
        const back = { withId: 'c', gave: 'hearts-6', got: 'hearts-6' }
        expect(describeExchanges([back], name)).toEqual([
            { cardId: 'hearts-6' },
            ' went to Carmen and came back.'
        ])
    })

    it('tells the Seer what lies buried and what will be led', () => {
        const seen = [{ playerId: 'a', buried: 'hearts-6', lead: 'stars-A' }, { playerId: 'b' }]
        expect(describeSeen(seen, name)).toEqual([
            'Ana buried ',
            { cardId: 'hearts-6' },
            '.',
            ' ',
            'Ana will lead ',
            { cardId: 'stars-A' },
            '.'
        ])
    })
})

describe('a first card led for its player', () => {
    it('opens the trick like any other lead', () => {
        const lead = {
            ...action('a', ActionType.LeadFirstCard, {
                source: ActionSource.System,
                revealsInfo: true,
                metadata: { playerId: 'a', cardId: 'hearts-6' }
            })
        }
        const next = action('b', ActionType.PlayCard, { cardId: 'hearts-7' })
        expect(historyEntries([lead, next], false)).toMatchObject([
            { kind: 'trick', plays: [{ playerId: 'a' }, { playerId: 'b' }] }
        ])
    })
})
