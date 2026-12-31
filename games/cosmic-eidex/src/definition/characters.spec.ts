import { assert, assertExists, GameEngine, type GameAction } from '@tabletop/common'
import { describe, expect, it } from 'vitest'
import { isEndHand } from '../actions/endHand.js'
import { GuggitalerPoints, HandPoints, Pack, Suit } from '../components/cards.js'
import {
    Character,
    Characters,
    HotPotatoCard,
    JackpotCard,
    PlayDirection
} from '../components/characters.js'
import { CosmicEidexGameStateValidator } from '../model/gameState.js'
import { HandVerdict } from '../model/victoryPoints.js'
import {
    buryAll,
    createGame,
    decideOnPower,
    playOutHand,
    setHands,
    startWithCharacters,
    step,
    TestMasterSeed,
    type TestSession
} from '../util/testHelper.js'
import { ActionType } from './actions.js'
import { CosmicEidexRuntime } from './runtime.js'
import { MachineState } from './states.js'

const revealsInfo = true

function player(session: TestSession, playerId: string) {
    const found = session.state.players.find((entry) => entry.playerId === playerId)
    assert(found, `${playerId} is at the table`)
    return found
}

function result(session: TestSession) {
    const found = session.actions.findLast(isEndHand)?.metadata
    assert(found, 'The hand was scored')
    return found
}

// Buries each seat's first card and plays the rest in order, from the seats' hands as set.
function playOut(session: TestSession, hands: readonly (readonly string[])[]) {
    const order = session.hydrated().seats()
    for (const [seat, playerId] of order.entries()) {
        session.bury(playerId, hands[seat]?.[0] ?? '')
    }
    playTricks(session, hands)
}

function playTricks(session: TestSession, hands: readonly (readonly string[])[]) {
    const order = session.hydrated().seats()
    while (session.state.machineState === MachineState.Playing) {
        const playerId = session.activePlayerId()
        const trick = session.state.tricks.length
        session.play(playerId, hands[order.indexOf(playerId)]?.[trick + 1] ?? '')
    }
}

describe('drawing characters', () => {
    it('gives everyone a different one, unless the table plays Basic Eidex', () => {
        const drawnIn = (characters: boolean) =>
            new GameEngine(CosmicEidexRuntime)
                .startGame(createGame({ characters }), { masterSeed: TestMasterSeed })
                .initialState.players.map((entry) => entry.character)
        expect(new Set(drawnIn(true)).size).toBe(3)
        expect(drawnIn(true)).not.toContain(undefined)
        expect(drawnIn(false)).toEqual([undefined, undefined, undefined])
    })
})

describe('the order of powers', () => {
    it('runs from the higher rank to the lower, and then everyone buries', () => {
        const { session, first, second, third } = startWithCharacters([
            Character.Wishbone,
            Character.SpeedTrap,
            Character.Thief
        ])
        expect(session.state.activePlayerIds).toEqual([third])
        session.act(third, ActionType.PassPower)
        expect(session.state.activePlayerIds).toEqual([second])
        expect(() => session.act(first, ActionType.PassPower)).toThrow()
        session.act(second, ActionType.SetBustScore, { bustScore: 90 })
        expect(session.state.activePlayerIds).toEqual([first])
        session.act(first, ActionType.PassPower)
        expect(session.state.machineState).toBe(MachineState.Burying)
    })
})

describe('the Trumphator', () => {
    const cast = [Character.Trumphator] as const

    it('leaves two of the dealer’s cards face down until she has decided', () => {
        const { session, first, third } = startWithCharacters(cast)
        expect(session.hand(third)).toHaveLength(10)
        expect(session.state.faceDown).toMatchObject({ holderId: third, count: 2 })
        expect(() => session.act(first, ActionType.PassPower)).toThrow()
        session.act(first, ActionType.PassPower, { revealsInfo })
        expect(session.hand(third)).toHaveLength(12)
        expect(session.state.faceDown).toBeUndefined()
    })

    it.each([
        ['the second card alone when it changes trumps', 'hearts-8', 'lizards-8', 1, 'hearts-8'],
        [
            'the third as well when the second changes nothing',
            'stars-8',
            'lizards-8',
            2,
            'lizards-8'
        ]
    ])('turns %s', (_, second, third, turned, turnedCard) => {
        const { session, first } = startWithCharacters(cast)
        session.edit((state) => {
            state.turnedCard = 'stars-K'
            assert(state.faceDown, 'Two cards lie face down')
            state.faceDown.cardIds = [second, third]
        })
        const [action] = session.act(first, ActionType.ChangeTrumps, { revealsInfo })
        expect(action).toMatchObject({ metadata: { turned: [second, third].slice(0, turned) } })
        expect(session.state.turnedCard).toBe(turnedCard)
    })

    it('may look at the third card only as its holder, and then turns only the second', () => {
        const { session: other, first } = startWithCharacters(cast)
        expect(other.validActions(first)).not.toContain(ActionType.PickUpCard)
        const { session, third } = startWithCharacters([undefined, undefined, Character.Trumphator])
        session.act(third, ActionType.PickUpCard, { revealsInfo })
        expect(session.hand(third)).toHaveLength(11)
        expect(session.validActions(third)).toEqual([ActionType.ChangeTrumps, ActionType.PassPower])
        session.edit((state) => {
            state.turnedCard = 'stars-K'
            assert(state.faceDown, 'One card lies face down')
            state.faceDown.cardIds = ['stars-8']
        })
        session.act(third, ActionType.ChangeTrumps, { revealsInfo })
        expect(session.state.turnedCard).toBe('stars-8')
        expect(session.hand(third)).toHaveLength(12)
    })
})

describe('the Thief', () => {
    it('takes the turned card for one of their own, known to the two of them', () => {
        const { session, first, second, third } = startWithCharacters([Character.Thief])
        const { turnedCard } = session.state
        const [given] = session.hand(first)
        assert(given, 'The Thief holds cards')
        session.act(first, ActionType.StealTurnedCard, { revealsInfo, givenCardId: given })
        expect(session.hand(first)).toContain(turnedCard)
        expect(session.hand(third)).toContain(given)
        expect(player(session, third).exchanges).toEqual([
            { withId: first, gave: turnedCard, got: given }
        ])
        const [stolen] = session.actions
        assertExists(stolen, 'The theft is recorded')
        const seen = CosmicEidexRuntime.visibility.actions.project(
            stolen,
            { kind: 'player', playerId: second },
            { config: {} }
        )
        expect(JSON.stringify(seen)).not.toContain(given)
    })

    it('steals the card the Trumphator turned, not the dealer’s last', () => {
        const { session, first, second } = startWithCharacters([
            Character.Thief,
            Character.Trumphator
        ])
        const last = session.state.turnedCard
        session.act(second, ActionType.ChangeTrumps, { revealsInfo })
        const { turnedCard } = session.state
        const [givenCardId] = session.hand(first)
        session.act(first, ActionType.StealTurnedCard, { revealsInfo, givenCardId })
        expect(turnedCard).not.toBe(last)
        expect(session.hand(first)).toContain(turnedCard)
        expect(session.hand(first)).not.toContain(last)
    })

    it.each([
        ['the 6 of trumps', 'hearts-K', 'hearts-6'],
        ['the 6 of an Ace’s suit', 'hearts-A', 'hearts-6'],
        ['the Ace of a 6’s suit', 'hearts-6', 'hearts-A']
    ])('who dealt it has it stolen by %s', (_, turnedCard, taker) => {
        const { session, first, third } = startWithCharacters([
            undefined,
            undefined,
            Character.Thief
        ])
        setHands(session, turnedCard, [
            [taker, 'stars-6'],
            ['stars-7', 'stars-8'],
            [turnedCard, 'stars-9']
        ])
        session.act(third, ActionType.GiveUpTurnedCard, { revealsInfo })
        expect(session.hand(third).toSorted()).toEqual([taker, 'stars-9'].toSorted())
        expect(session.hand(first).toSorted()).toEqual([turnedCard, 'stars-6'].toSorted())
    })

    it('can only pass when they hold both cards', () => {
        const { session, third } = startWithCharacters([undefined, undefined, Character.Thief])
        setHands(session, 'hearts-K', [['stars-6'], ['stars-7'], ['hearts-K', 'hearts-6']])
        expect(session.validActions(third)).toEqual([ActionType.PassPower])
    })
})

describe('the Hot Potato', () => {
    const cast = [Character.HotPotato] as const

    it('is not offered with Ravens trumps, or with two players at 6', () => {
        const stateAt = (...points: [number, number, number]) =>
            startWithCharacters(cast, points).session.state.machineState
        expect(stateAt(6, 0, 5)).toBe(MachineState.UsingPowers)
        expect(stateAt(6, 0, 6)).toBe(MachineState.Burying)
        const { session, first } = startWithCharacters([Character.HotPotato, Character.Trader])
        session.edit((state) => {
            state.turnedCard = 'ravens-K'
        })
        session.act(session.activePlayerId(), ActionType.PassPower)
        expect(session.state.machineState).toBe(MachineState.Burying)
        expect(session.validActions(first)).toEqual([ActionType.BuryCard])
    })

    it.each([
        ['loses the hand to the other two', 'lizards-6', HandVerdict.HotPotato, [0, 1, 1]],
        ['but not to a player who wins every trick', 'lizards-10', HandVerdict.Match, [2, 0, 0]]
    ])('%s', (_, lead, verdict, after) => {
        const { session, first } = startWithCharacters(cast)
        session.act(first, ActionType.DeclareHotPotato)
        const hands = [
            ['stars-6', 'ravens-A', lead],
            ['stars-8', HotPotatoCard, 'lizards-7'],
            ['stars-9', 'ravens-6', 'lizards-8']
        ]
        setHands(session, 'hearts-K', hands)
        playOut(session, hands)
        expect(result(session).verdict).toBe(verdict)
        expect(result(session).players.map((entry) => entry.after)).toEqual(after)
    })

    it('may not be buried', () => {
        const { session, first, second } = startWithCharacters(cast)
        session.act(first, ActionType.DeclareHotPotato)
        setHands(session, 'hearts-K', [['stars-6'], [HotPotatoCard, 'stars-7'], ['stars-8']])
        expect(session.hydrated().buryableCards(second)).toEqual(['stars-7'])
        expect(() => session.bury(second, HotPotatoCard)).toThrow()
    })
})

describe('the Speed Trap', () => {
    it.each([
        [80, HandVerdict.Bust],
        [120, HandVerdict.HighAndLow]
    ])('sets the bust score at %i', (bustScore, verdict) => {
        const { session, first } = startWithCharacters([Character.SpeedTrap])
        expect(() => session.act(first, ActionType.SetBustScore, { bustScore: 79 })).toThrow()
        session.act(first, ActionType.SetBustScore, { bustScore })
        const hands = [
            ['stars-A', 'hearts-J', 'hearts-9', 'hearts-A', 'stars-6'],
            ['stars-10', 'hearts-10', 'hearts-K', 'hearts-Q', 'stars-9'],
            ['ravens-K', 'ravens-10', 'lizards-A', 'lizards-6', 'stars-7']
        ]
        setHands(session, 'hearts-7', hands)
        playOut(session, hands)
        const scored = result(session)
        expect(scored.bustScore).toBe(bustScore)
        expect(Math.max(...scored.players.map((entry) => entry.points))).toBeGreaterThanOrEqual(80)
        expect(scored.verdict).toBe(verdict)
    })
})

describe('the Jackpot', () => {
    it('collects tricks of Ravens and Lizards with its owner’s buried card, for one winner', () => {
        const { session, first, second } = startWithCharacters([Character.Jackpot])
        session.act(first, ActionType.DeclareJackpot, { cardId: JackpotCard.Hearts })
        const hands = [
            ['stars-A', 'ravens-A', 'hearts-6', 'lizards-A'],
            ['lizards-K', 'ravens-10', 'hearts-8', 'lizards-6'],
            ['lizards-Q', 'ravens-6', 'hearts-7', 'lizards-7']
        ]
        setHands(session, 'stars-8', hands)
        playOut(session, hands)
        const scored = result(session)
        expect(scored.jackpot).toEqual({
            cardId: JackpotCard.Hearts,
            playerId: first,
            winnerId: second,
            cards: ['ravens-A', 'ravens-10', 'ravens-6'],
            points: 11 + 21
        })
        // The second leads the last trick, which comes after the jackpot was won.
        expect(scored.players.map((entry) => entry.points)).toEqual([11 + 5, 32 + 4, 3])
        expect(scored.players.map((entry) => entry.tricks)).toEqual([2, 1, 0])
    })

    it('keeps the winning card from being buried', () => {
        const { session, first, second } = startWithCharacters([Character.Jackpot])
        session.act(first, ActionType.DeclareJackpot, { cardId: JackpotCard.Stars })
        setHands(session, 'hearts-K', [['stars-6'], ['stars-7', 'hearts-7'], ['stars-8']])
        expect(session.hydrated().buryableCards(second)).toEqual(['hearts-7'])
    })
})

describe('the Wishbone', () => {
    it('gets the card named, for one drawn at random from their own hand', () => {
        const { session, first, second } = startWithCharacters([Character.Wishbone])
        const before = session.hand(first)
        const [cardId] = session.hand(second)
        expect(() =>
            session.act(first, ActionType.WishForCard, { revealsInfo, cardId: before[0] })
        ).toThrow()
        const [action] = session.act(first, ActionType.WishForCard, { revealsInfo, cardId })
        expect(action).toMatchObject({ metadata: { giverId: second } })
        expect(session.hand(first)).toContain(cardId)
        const [exchange] = player(session, second).exchanges ?? []
        expect(before).toContain(exchange?.got)
        expect(session.hand(second)).toContain(exchange?.got)
        expect(session.hand(first)).toHaveLength(12)
    })
})

describe('the Trader', () => {
    it('swaps hands with a player who agrees, once before the first card', () => {
        const { session, first, second } = startWithCharacters([Character.Trader])
        const [mine, theirs] = [session.hand(first), session.hand(second)]
        session.act(first, ActionType.OfferTrade, { toId: second })
        expect(session.state.activePlayerIds).toEqual([second])
        session.act(second, ActionType.AcceptTrade, { revealsInfo })
        expect(session.hand(first)).toEqual(theirs)
        expect(session.hand(second)).toEqual(mine)
        buryAll(session)
        expect(session.state.machineState).toBe(MachineState.Playing)
    })

    it('may ask the other player after a refusal, and is asked again after burying', () => {
        const { session, first, second, third } = startWithCharacters([Character.Trader])
        session.act(first, ActionType.OfferTrade, { toId: second })
        session.act(second, ActionType.RefuseTrade)
        expect(session.hydrated().tradePartners()).toEqual([third])
        session.act(first, ActionType.OfferTrade, { toId: third })
        session.act(third, ActionType.RefuseTrade)
        expect(session.state.machineState).toBe(MachineState.Burying)
        buryAll(session)
        expect(session.state.activePlayerIds).toEqual([first])
        expect(session.validActions(first)).toEqual([ActionType.OfferTrade, ActionType.PassPower])
    })

    it('is asked again before burying only when another power was used', () => {
        const used = startWithCharacters([Character.Trader, Character.HotPotato])
        used.session.edit((state) => {
            state.turnedCard = 'hearts-K'
        })
        used.session.act(used.first, ActionType.PassPower)
        used.session.act(used.second, ActionType.DeclareHotPotato)
        expect(used.session.state.activePlayerIds).toEqual([used.first])
        const unused = startWithCharacters([Character.Trader, Character.Jackpot])
        unused.session.act(unused.first, ActionType.PassPower)
        unused.session.act(unused.second, ActionType.PassPower)
        expect(unused.session.state.machineState).toBe(MachineState.Burying)
    })

    it('is asked after each trick until she stops for the hand', () => {
        const { session, first } = startWithCharacters([Character.Trader])
        session.act(first, ActionType.PassPower)
        buryAll(session)
        session.act(first, ActionType.PassPower)
        for (let card = 0; card < 3; card++) {
            step(session)
        }
        expect(session.state.machineState).toBe(MachineState.UsingPowers)
        session.act(first, ActionType.PassPower, { restOfHand: true })
        for (let card = 0; card < 3; card++) {
            step(session)
        }
        expect(session.state.machineState).toBe(MachineState.Playing)
    })

    it('hands over the cards the Trumphator has yet to turn', () => {
        const { session, first, second, third } = startWithCharacters([
            Character.Trader,
            Character.Trumphator
        ])
        session.act(first, ActionType.OfferTrade, { toId: third })
        session.act(third, ActionType.AcceptTrade, { revealsInfo })
        expect(session.state.faceDown?.holderId).toBe(first)
        session.act(second, ActionType.PassPower, { revealsInfo })
        expect(session.hand(first)).toHaveLength(12)
        expect(session.hand(first)).toContain(session.state.turnedCard)
    })
})

describe('the hand after a Hot Potato', () => {
    const hands = [
        ['stars-6', 'lizards-A', 'ravens-A', 'lizards-8'],
        ['stars-8', 'lizards-7', HotPotatoCard, 'lizards-9'],
        ['stars-9', 'lizards-K', 'ravens-6', 'lizards-10']
    ]

    it('ends once its taker can no longer win every trick', () => {
        const { session, first } = startWithCharacters([Character.HotPotato])
        session.act(first, ActionType.DeclareHotPotato)
        // The second player wins the first trick, and the first takes the Hot Potato.
        const [mine = [], ...others] = hands
        setHands(session, 'hearts-K', [
            ['stars-6', 'lizards-6', 'ravens-A', 'lizards-8'],
            ...others
        ])
        expect(mine).toHaveLength(4)
        for (const [seat, playerId] of session.hydrated().seats().entries()) {
            session.bury(playerId, hands[seat]?.[0] ?? '')
        }
        const plays = ['lizards-6', 'lizards-7', 'lizards-K', 'ravens-6', 'ravens-A', HotPotatoCard]
        for (const cardId of plays) {
            session.play(session.activePlayerId(), cardId)
        }
        expect(result(session)).toMatchObject({ verdict: HandVerdict.HotPotato, endedEarly: true })
        expect(result(session).players.map((entry) => entry.after)).toEqual([0, 1, 1])
        expect(result(session).players.some((entry) => entry.lastTrick)).toBe(false)
    })

    it('goes on while its taker has won every trick', () => {
        const { session, first } = startWithCharacters([Character.HotPotato])
        session.act(first, ActionType.DeclareHotPotato)
        setHands(session, 'hearts-K', hands)
        playOut(session, hands)
        expect(result(session).endedEarly).toBeUndefined()
        expect(
            session.actions.filter((action) => action.type === ActionType.PlayCard)
        ).toHaveLength(9)
    })
})

describe('the Laser', () => {
    it('buries at random for the others and leads for another player', () => {
        const { session, first, second, third } = startWithCharacters([undefined, Character.Laser])
        const [action] = session.act(second, ActionType.FireLaser, { revealsInfo })
        expect(action).toMatchObject({ metadata: { buriedFor: [first, third], refusedBy: [] } })
        expect(session.state.activePlayerIds).toEqual([second])
        step(session)
        expect(session.state.trick?.plays.map((play) => play.playerId)).toEqual([first])
        expect(session.state.activePlayerIds).toEqual([second])
    })

    it('leaves the lead to the Laser when it is theirs, and everything alone when it passes', () => {
        const { session, first } = startWithCharacters([Character.Laser])
        session.act(first, ActionType.FireLaser, { revealsInfo })
        step(session)
        expect(session.state.trick?.plays).toEqual([])
        const idle = startWithCharacters([undefined, Character.Laser])
        idle.session.act(idle.second, ActionType.PassPower)
        expect(idle.session.state.activePlayerIds).toHaveLength(3)
        buryAll(idle.session)
        expect(idle.session.state.trick?.plays).toEqual([])
    })

    it('draws again when a card may not be buried', () => {
        const { session, first, second } = startWithCharacters([
            Character.Laser,
            undefined,
            Character.Guggitaler
        ])
        const kings = Array.from({ length: 11 }, () => 'stars-K')
        setHands(session, 'hearts-K', [['stars-6'], [...kings, 'stars-7'], ['stars-8']])
        const [action] = session.act(first, ActionType.FireLaser, { revealsInfo })
        expect(player(session, second).buried).toEqual(['stars-7'])
        expect(action).toMatchObject({ metadata: { refusedBy: expect.arrayContaining([second]) } })
    })
})

describe('the Seer', () => {
    it('buries last, having seen the other buried cards and the lead, which is then played', () => {
        const { session, first, second, third } = startWithCharacters([undefined, Character.Seer])
        expect(session.state.activePlayerIds.toSorted()).toEqual([first, third].toSorted())
        expect(session.validActions(first)).toEqual([ActionType.ChooseLead])
        const [lead = '', mine = ''] = session.hand(first)
        const [theirs = ''] = session.hand(third)
        session.chooseLead(first, lead)
        expect(() => session.bury(first, lead)).toThrow()
        session.bury(first, mine)
        session.bury(third, theirs)
        expect(player(session, second).seen).toEqual([
            { playerId: first, buried: mine, lead },
            { playerId: third, buried: theirs }
        ])
        expect(session.state.activePlayerIds).toEqual([second])
        step(session)
        expect(session.state.trick?.plays).toEqual([{ playerId: first, cardId: lead }])
    })

    it('chooses their own lead', () => {
        const { session, first } = startWithCharacters([Character.Seer])
        buryAll(session)
        expect(session.state.trick?.plays).toEqual([])
        expect(player(session, first).seen).toHaveLength(2)
    })

    it('is spared by the Laser, whose own card stays hidden', () => {
        const { session, first, second, third } = startWithCharacters([
            undefined,
            Character.Laser,
            Character.Seer
        ])
        session.act(second, ActionType.FireLaser, { revealsInfo })
        const drawn = player(session, first)
        expect(session.state.activePlayerIds).toEqual([second])
        step(session)
        expect(player(session, third).seen).toEqual([
            { playerId: first, buried: drawn.buried?.[0], lead: drawn.chosenLead },
            { playerId: second }
        ])
    })

    it('keeps the Trader from swapping for the hand whose lead was shown', () => {
        const { session, second, third } = startWithCharacters([
            undefined,
            Character.Trader,
            Character.Seer
        ])
        session.act(second, ActionType.PassPower)
        buryAll(session)
        expect(session.hydrated().tradePartners()).toEqual([third])
        const leading = startWithCharacters([Character.Trader, Character.Seer])
        leading.session.act(leading.first, ActionType.PassPower)
        buryAll(leading.session)
        expect(leading.session.state.trick?.plays).toHaveLength(1)
    })
})

describe('the Grave Robber', () => {
    it('buries a card for another player and picks up the one they buried', () => {
        const { session, first, second } = startWithCharacters([Character.GraveRobber])
        buryAll(session)
        const [loot = ''] = player(session, second).buried ?? []
        const [cardId = ''] = session.hand(first)
        session.act(first, ActionType.RobGrave, { revealsInfo, victimId: second, cardId })
        expect(session.hand(first)).toContain(loot)
        expect(session.hand(first)).toHaveLength(11)
        expect(player(session, second).buried).toEqual([cardId])
        expect(player(session, second).exchanges).toEqual([
            { withId: first, gave: loot, got: cardId, robbed: true }
        ])
    })

    it('acts before the Trader and the rest', () => {
        const { session, third } = startWithCharacters([
            Character.TeaParty,
            Character.Compass,
            Character.GraveRobber
        ])
        buryAll(session)
        expect(session.state.activePlayerIds).toEqual([third])
    })
})

describe('the Tea Party', () => {
    it('gets a card from both others at once, then gives each of them one', () => {
        const { session, first, second, third } = startWithCharacters([Character.TeaParty])
        buryAll(session)
        const [fromSecond = ''] = session.hand(second)
        const [fromThird = ''] = session.hand(third)
        const mine = session.hand(first)
        session.act(third, ActionType.GiveCard, { cardId: fromThird })
        expect(session.hand(first)).toEqual(mine)
        expect(session.state.activePlayerIds).toEqual([second])
        session.act(second, ActionType.GiveCard, { cardId: fromSecond })
        expect(session.hand(first)).toHaveLength(13)
        expect(player(session, first).received).toEqual([
            { fromId: second, cardId: fromSecond },
            { fromId: third, cardId: fromThird }
        ])
        const gifts = [
            { toId: second, cardId: mine[0] },
            { toId: third, cardId: fromThird }
        ]
        expect(() =>
            session.act(first, ActionType.ReturnCards, { revealsInfo, gifts: gifts.slice(1) })
        ).toThrow()
        session.act(first, ActionType.ReturnCards, { revealsInfo, gifts })
        expect(session.hand(first)).toHaveLength(11)
        expect(session.hand(second)).toContain(mine[0])
        expect(session.hand(third)).toContain(fromThird)
        const given = session.actions.findLast((action) => action.type === ActionType.ReturnCards)
        assert(given, 'The cards were given')
        const seen = CosmicEidexRuntime.visibility.actions.project(
            given,
            { kind: 'player', playerId: third },
            { config: {} }
        )
        expect(JSON.stringify(seen)).not.toContain(mine[0])
        expect(player(session, second).exchanges).toEqual([
            { withId: first, gave: fromSecond, got: mine[0] }
        ])
    })
})

describe('the Predictor', () => {
    const hands = [
        ['stars-6', 'lizards-A', 'lizards-6'],
        ['stars-8', 'lizards-10', 'ravens-A'],
        ['stars-9', 'lizards-7', 'lizards-9']
    ]

    it.each([
        ['takes both points for just the score announced', 21, HandVerdict.Predicted, [2, 0, 0]],
        ['scores as usual otherwise', 22, HandVerdict.HighAndLow, [1, 1, 0]]
    ])('%s', (_, score, verdict, after) => {
        const { session, first } = startWithCharacters([Character.Predictor])
        setHands(session, 'hearts-K', hands)
        for (const [seat, playerId] of session.hydrated().seats().entries()) {
            session.bury(playerId, hands[seat]?.[0] ?? '')
        }
        session.act(first, ActionType.AnnounceScore, { score })
        playTricks(session, hands)
        expect(result(session).prediction).toMatchObject({ announced: score, scored: 21 })
        expect(result(session).verdict).toBe(verdict)
        expect(result(session).players.map((entry) => entry.after)).toEqual(after)
    })

    it('needs a trick of their own', () => {
        const { session, third } = startWithCharacters([undefined, undefined, Character.Predictor])
        setHands(session, 'hearts-K', hands)
        for (const [seat, playerId] of session.hydrated().seats().entries()) {
            session.bury(playerId, hands[seat]?.[0] ?? '')
        }
        session.act(third, ActionType.AnnounceScore, { score: 0 })
        for (const cardId of ['lizards-A', 'lizards-10', 'lizards-7', 'lizards-6', 'ravens-A']) {
            session.play(session.activePlayerId(), cardId)
        }
        session.edit((state) => {
            const last = state.players.find((entry) => entry.playerId === third)
            assert(last, 'The Predictor is at the table')
            last.hand = ['stars-7']
        })
        session.play(third, 'stars-7')
        expect(result(session).prediction).toMatchObject({ announced: 0, scored: 0 })
        expect(result(session).verdict).not.toBe(HandVerdict.Predicted)
    })
})

describe('the Revaluator', () => {
    it('may not name a card of their own, buried or in hand', () => {
        const { session, first, second } = startWithCharacters([Character.Revaluator])
        buryAll(session)
        const [held] = session.hand(first)
        const [buried] = player(session, first).buried ?? []
        for (const cardId of [held, buried]) {
            expect(() =>
                session.act(first, ActionType.RevalueCard, { cardId, highest: true })
            ).toThrow()
        }
        const [cardId] = session.hand(second)
        session.act(first, ActionType.RevalueCard, { cardId, highest: true })
        expect(session.state.revalued).toEqual({ cardId, highest: true })
    })
})

describe('the Guggitaler', () => {
    const hands = [
        ['hearts-6', 'hearts-A', 'lizards-A'],
        ['lizards-6', 'hearts-7', 'stars-K'],
        ['stars-9', 'hearts-8', 'lizards-9']
    ]

    it('counts only Hearts and the King of Stars', () => {
        const { session, first } = startWithCharacters([Character.Guggitaler])
        setHands(session, 'ravens-K', hands)
        expect(session.hydrated().buryableCards(session.hydrated().seats()[1] ?? '')).not.toContain(
            'stars-K'
        )
        for (const [seat, playerId] of session.hydrated().seats().entries()) {
            session.bury(playerId, hands[seat]?.[0] ?? '')
        }
        session.act(first, ActionType.DeclareGuggitaler)
        playTricks(session, hands)
        expect(result(session).guggitaler).toBe(true)
        expect(result(session).players.map((entry) => entry.points)).toEqual([1 + 3 + 4, 0, 0])
    })

    it('puts the Hot Potato out of force', () => {
        const { session, first, second } = startWithCharacters([
            Character.HotPotato,
            Character.Guggitaler
        ])
        session.act(first, ActionType.DeclareHotPotato)
        buryAll(session)
        session.act(second, ActionType.DeclareGuggitaler)
        playOutHand(session)
        expect(result(session).hotPotatoTakerId).toBeUndefined()
        expect(result(session).players.reduce((sum, entry) => sum + entry.points, 0)).toBe(
            GuggitalerPoints
        )
    })
})

describe('the Compass', () => {
    it('decides the direction, and may reverse it twice between tricks', () => {
        const { session, first, second, third } = startWithCharacters([Character.Compass])
        buryAll(session)
        const { Clockwise, Counterclockwise } = PlayDirection
        session.act(first, ActionType.SetDirection, { direction: Counterclockwise })
        expect(session.state.activePlayerIds).toEqual([first])
        step(session)
        expect(session.state.activePlayerIds).toEqual([third])
        step(session)
        expect(session.state.activePlayerIds).toEqual([second])
        step(session)
        expect(() =>
            session.act(first, ActionType.SetDirection, { direction: Counterclockwise })
        ).toThrow()
        for (const direction of [Clockwise, Counterclockwise]) {
            session.act(first, ActionType.SetDirection, { direction })
            for (let card = 0; card < 3; card++) {
                step(session)
            }
        }
        expect(session.state.machineState).toBe(MachineState.Playing)
    })
})

describe('Black Friday', () => {
    it('moves the points of a suit to the Ravens of the same rank', () => {
        const { session, first } = startWithCharacters([Character.BlackFriday])
        const hands = [
            ['hearts-6', 'stars-J'],
            ['lizards-6', 'ravens-J'],
            ['ravens-9', 'stars-A']
        ]
        setHands(session, 'stars-K', hands)
        for (const [seat, playerId] of session.hydrated().seats().entries()) {
            session.bury(playerId, hands[seat]?.[0] ?? '')
        }
        expect(() => session.act(first, ActionType.DevalueSuit, { suit: Suit.Ravens })).toThrow()
        session.act(first, ActionType.DevalueSuit, { suit: Suit.Stars })
        playTricks(session, hands)
        // Trump Jack 20 and Nel 14 move to the Ravens, and the Jack of Stars still wins.
        expect(result(session).players.map((entry) => entry.points)).toEqual([22 + 5, 0, 14])
    })
})

// A player's device sees only its own view. It offers the same choices as the host and, where it can
// work out what a choice does, arrives at the same view the host sends.
function expectSameOnOwnDevice(
    session: TestSession,
    before: TestSession['state'],
    processed: readonly GameAction[]
) {
    const [action] = processed
    assert(action?.playerId, 'A player acted')
    const { game } = session
    const perspective = { kind: 'player', playerId: action.playerId } as const
    const view = (state: TestSession['state']) => {
        assert(CosmicEidexGameStateValidator.Check(state), 'The game is canonical')
        return CosmicEidexRuntime.visibility.state.project(state, perspective, {
            config: game.config
        })
    }
    const engine = new GameEngine(CosmicEidexRuntime)
    expect(
        engine.getValidActionTypesForPlayer(game, view(before), action.playerId, { perspective })
    ).toEqual(engine.getValidActionTypesForPlayer(game, before, action.playerId))
    if (processed.some((one) => one.revealsInfo)) {
        return
    }
    const { undoPatch: _undo, forwardPatch: _forward, ...submitted } = action
    const { updatedState } = engine.executeAction({
        game,
        state: view(before),
        action: submitted,
        perspective
    })
    expect(view(session.state)).toEqual(updatedState)
}

const AllTriples = Characters.flatMap((a, index) =>
    Characters.slice(index + 1).flatMap((b, next) =>
        Characters.slice(index + next + 2).map((c) => [a, b, c] as const)
    )
)

// Enough casts that every two characters meet.
function meetings(): (typeof AllTriples)[number][] {
    const pairsOf = ([a, b, c]: (typeof AllTriples)[number]) => [
        `${a} ${b}`,
        `${a} ${c}`,
        `${b} ${c}`
    ]
    const met = new Set<string>()
    const chosen: (typeof AllTriples)[number][] = []
    for (const fresh of [3, 2, 1]) {
        for (const triple of AllTriples) {
            const pairs = pairsOf(triple)
            if (pairs.filter((pair) => !met.has(pair)).length >= fresh) {
                pairs.forEach((pair) => met.add(pair))
                chosen.push(triple)
            }
        }
    }
    return chosen
}

const Triples = meetings()

// Every cast plays hands with powers and cards chosen at random.
describe.each(Triples)('%s, %s and %s together', (...cast) => {
    it('lose no card or point, and show nobody what they may not see', () => {
        const { session } = startWithCharacters(cast)
        let random = Triples.findIndex((triple) => triple.every((one, i) => one === cast[i])) + 1
        const pick = (count: number) => {
            random = (random * 48271) % 2147483647
            return random % count
        }
        for (let hands = 0; hands < 3 && session.state.machineState !== MachineState.EndOfGame;) {
            const { state } = session
            assert(CosmicEidexGameStateValidator.Check(state), 'The game is canonical')
            const cards = [
                ...state.players.flatMap((entry) => [
                    ...(entry.hand ?? []),
                    ...(entry.buried ?? []),
                    ...(state.power?.receivedGifts ? [] : [entry.gift ?? []].flat())
                ]),
                ...(state.faceDown?.cardIds ?? []),
                ...[...state.tricks, state.trick]
                    .flatMap((trick) => trick?.plays ?? [])
                    .map((play) => play.cardId)
            ]
            expect(cards.toSorted()).toEqual(Pack.cards.map((card) => card.id).toSorted())
            for (const { playerId } of state.players) {
                const view = CosmicEidexRuntime.visibility.state.project(
                    state,
                    { kind: 'player', playerId },
                    { config: {} }
                )
                CosmicEidexRuntime.hydrator.hydrateState(view)
                expect(view.faceDown?.cardIds).toBeUndefined()
                expect(
                    view.players.filter(
                        ({ hand, buried, exchanges, chosenLead, gift, received, seen }) =>
                            hand ?? buried ?? exchanges ?? chosenLead ?? gift ?? received ?? seen
                    )
                ).toHaveLength(1)
            }
            const processed =
                state.machineState === MachineState.UsingPowers
                    ? decideOnPower(session, pick)
                    : step(session)
            expectSameOnOwnDevice(session, state, processed)
            if (processed.some(isEndHand)) {
                const { players, guggitaler, endedEarly } = result(session)
                const total = players.reduce((sum, entry) => sum + entry.points, 0)
                if (!endedEarly) {
                    expect(total).toBe(guggitaler ? GuggitalerPoints : HandPoints)
                }
                hands++
            }
        }
    })
})
