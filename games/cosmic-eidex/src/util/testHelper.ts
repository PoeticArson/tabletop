import {
    ActionSource,
    assert,
    assertExists,
    GameEngine,
    PlayerStatus,
    type GameAction,
    type GameConfig
} from '@tabletop/common'
import { HandPoints, Pack, Suit, trumpOf } from '../components/cards.js'
import {
    Character,
    DevaluedSuits,
    JackpotCard,
    LowestBustScore,
    PlayDirection,
    PowerWindow
} from '../components/characters.js'
import { ActionType } from '../definition/actions.js'
import { Definition } from '../definition/definition.js'
import { CosmicEidexInfo, PlayerCount } from '../definition/info.js'
import { CosmicEidexRuntime } from '../definition/runtime.js'
import { MachineState } from '../definition/states.js'
import type { CosmicEidexProjectedState } from '../model/gameState.js'

export const TestMasterSeed = '0123456789abcdef0123456789abcdef'

export function createGame(config: GameConfig = {}) {
    return CosmicEidexRuntime.initializer.initializeGame(
        {
            id: 'cosmic-eidex-test',
            typeId: CosmicEidexInfo.id,
            ownerId: 'owner',
            config,
            players: Array.from({ length: PlayerCount }, (_, index) => ({
                id: `p${index}`,
                name: `Player ${index}`,
                isHuman: true,
                status: PlayerStatus.Joined
            }))
        },
        Definition
    )
}

export type TestGame = ReturnType<typeof createGame>

export function startTestGame(masterSeed: string = TestMasterSeed) {
    const engine = new GameEngine(CosmicEidexRuntime)
    const { initialState, startedGame } = engine.startGame(createGame(), { masterSeed })
    return createTestSession(startedGame, initialState)
}

export function createTestSession(game: TestGame, initialState: CosmicEidexProjectedState) {
    const engine = new GameEngine(CosmicEidexRuntime)
    let state = initialState
    let actionCount = 0
    const actions: GameAction[] = []

    function act(playerId: string, type: string, payload: Record<string, unknown> = {}) {
        const action: GameAction = {
            id: `test-${actionCount++}`,
            gameId: game.id,
            playerId,
            source: ActionSource.User,
            type,
            ...payload
        }
        const result = engine.executeCanonicalAction({ game, state, action })
        state = result.updatedState
        actions.push(...result.processedActions)
        return result.processedActions
    }

    return {
        game,
        actions,
        get state() {
            return state
        },
        edit(change: (draft: CosmicEidexProjectedState) => void) {
            const draft = structuredClone(state)
            change(draft)
            state = draft
        },
        hydrated() {
            return CosmicEidexRuntime.hydrator.hydrateState(structuredClone(state))
        },
        validActions(playerId: string) {
            return engine.getValidActionTypesForPlayer(game, state, playerId)
        },
        activePlayerId() {
            const [playerId] = state.activePlayerIds
            assertExists(playerId, `Nobody is active in ${state.machineState}`)
            return playerId
        },
        hand(playerId: string): string[] {
            return state.players.find((player) => player.playerId === playerId)?.hand ?? []
        },
        bury(playerId: string, cardId: string) {
            return act(playerId, ActionType.BuryCard, {
                cardId,
                simultaneousGroupId: `burying-${state.roundManager.series.length}`
            })
        },
        chooseLead(playerId: string, cardId: string) {
            return act(playerId, ActionType.ChooseLead, {
                cardId,
                simultaneousGroupId: `burying-${state.roundManager.series.length}`
            })
        },
        act,
        play(playerId: string, cardId: string) {
            return act(playerId, ActionType.PlayCard, { cardId })
        }
    }
}

export type TestSession = ReturnType<typeof createTestSession>

// A game whose seats, from the dealer's left, hold these characters, dealt afresh for them.
export function startWithCharacters(
    characters: readonly [Character?, Character?, Character?],
    victoryPoints: readonly [number, number, number] = [0, 0, 0]
) {
    const session = startTestGame()
    const order = session.hydrated().seats()
    session.edit((draft) => {
        const state = CosmicEidexRuntime.hydrator.hydrateState(structuredClone(draft))
        for (const [index, playerId] of order.entries()) {
            const player = state.player(playerId)
            const character = characters[index]
            if (character !== undefined) {
                player.character = character
            }
            player.victoryPoints = victoryPoints[index] ?? 0
        }
        // A deal that turns a Raven would leave the Hot Potato without a power.
        do {
            state.roundManager.series = []
            state.dealHand(state.getProtectedPrng().random)
        } while (trumpOf(state.mode()) === Suit.Ravens)
        state.machineState = state.phase()
        state.activePlayerIds = state.playersToAct()
        Object.assign(draft, state.dehydrate())
    })
    const [first, second, third] = order
    assert(first && second && third, 'Three players sit down')
    return { session, first, second, third }
}

// Gives the seats, from the dealer's left, these hands, and turns this card.
export function setHands(
    session: TestSession,
    turnedCard: string,
    hands: readonly (readonly string[])[]
) {
    const order = session.hydrated().seats()
    session.edit((state) => {
        state.turnedCard = turnedCard
        for (const player of state.players) {
            player.hand = [...(hands[order.indexOf(player.playerId)] ?? [])]
            player.handCount = player.hand.length
        }
    })
}

// The Trumphator's pass has the face-down cards picked up.
export function passing(session: TestSession) {
    return session.state.power?.waiting[0] === Character.Trumphator ? { revealsInfo: true } : {}
}

export function othersThan(session: TestSession, playerId: string): string[] {
    return session
        .hydrated()
        .seats()
        .filter((id) => id !== playerId)
}

// Takes one of the choices on offer to the owner of a power; `pick` chooses among them.
export function decideOnPower(session: TestSession, pick: (count: number) => number) {
    const playerId = session.activePlayerId()
    const state = session.hydrated()
    const oneOf = <T>(choices: readonly T[]): T => {
        const choice = choices[pick(choices.length)]
        assertExists(choice, 'There is something to choose from')
        return choice
    }
    const type = oneOf(session.validActions(playerId))
    const revealsInfo = true
    switch (type) {
        case ActionType.OfferTrade:
            return session.act(playerId, type, { toId: oneOf(state.tradePartners()) })
        case ActionType.StealTurnedCard:
            return session.act(playerId, type, {
                revealsInfo,
                givenCardId: oneOf(session.hand(playerId))
            })
        case ActionType.SetBustScore:
            return session.act(playerId, type, { bustScore: LowestBustScore + pick(41) })
        case ActionType.DeclareJackpot:
            return session.act(playerId, type, { cardId: oneOf(Object.values(JackpotCard)) })
        case ActionType.WishForCard: {
            const mine = session.hand(playerId)
            const cardId = oneOf(Pack.cards.filter((card) => !mine.includes(card.id))).id
            return session.act(playerId, type, { revealsInfo, cardId })
        }
        case ActionType.RobGrave:
            return session.act(playerId, type, {
                revealsInfo,
                victimId: oneOf(othersThan(session, playerId)),
                cardId: oneOf(state.buryableCards(playerId))
            })
        case ActionType.GiveCard:
            return session.act(playerId, type, {
                cardId: oneOf(state.player(playerId).freeCards()),
                simultaneousGroupId: `tea-${state.handNumber()}`
            })
        case ActionType.ReturnCards: {
            const cardIds = state.player(playerId).freeCards()
            const first = pick(cardIds.length)
            return session.act(playerId, type, {
                revealsInfo,
                gifts: othersThan(session, playerId).map((toId, index) => ({
                    toId,
                    cardId: cardIds[(first + index) % cardIds.length]
                }))
            })
        }
        case ActionType.AnnounceScore:
            return session.act(playerId, type, { score: pick(HandPoints + 1) })
        case ActionType.RevalueCard: {
            const { hand = [], buried = [] } = state.player(playerId)
            const cards = Pack.cards.filter(({ id }) => ![...hand, ...buried].includes(id))
            return session.act(playerId, type, { cardId: oneOf(cards).id, highest: pick(2) === 0 })
        }
        case ActionType.SetDirection:
            return session.act(playerId, type, {
                direction: oneOf(
                    Object.values(PlayDirection).filter(
                        (way) =>
                            state.power?.window === PowerWindow.Buried ||
                            way !== state.playDirection()
                    )
                )
            })
        case ActionType.DevalueSuit:
            return session.act(playerId, type, { suit: oneOf(DevaluedSuits) })
        case ActionType.DeclareGuggitaler:
            return session.act(playerId, type)
        case ActionType.FireLaser:
        case ActionType.AcceptTrade:
        case ActionType.ChangeTrumps:
        case ActionType.PickUpCard:
        case ActionType.GiveUpTurnedCard:
            return session.act(playerId, type, { revealsInfo })
        default:
            return session.act(playerId, type, passing(session))
    }
}

export function step(session: TestSession) {
    const playerId = session.activePlayerId()
    if (session.validActions(playerId).includes(ActionType.ChooseLead)) {
        const [cardId] = session.hydrated().leadableCards(playerId)
        return session.chooseLead(playerId, cardId ?? '')
    }
    if (session.state.machineState === MachineState.Burying) {
        const [cardId] = session.hydrated().buryableCards(playerId)
        assertExists(cardId, `${playerId} holds a card to bury`)
        return session.bury(playerId, cardId)
    }
    const [cardId] = session.hydrated().legalPlays(playerId)
    assertExists(cardId, `${playerId} holds a card to play`)
    return session.play(playerId, cardId)
}

export function buryAll(session: TestSession) {
    while (session.state.machineState === MachineState.Burying) {
        step(session)
    }
}

export function playOutHand(session: TestSession) {
    const hand = session.state.roundManager.series.length
    while (
        session.state.machineState !== MachineState.EndOfGame &&
        session.state.roundManager.series.length === hand
    ) {
        step(session)
    }
}

const LongestTestGame = 200

export function playOutGame(session: TestSession) {
    while (session.state.machineState !== MachineState.EndOfGame) {
        assert(
            session.state.roundManager.series.length < LongestTestGame,
            'The test game goes on too long'
        )
        playOutHand(session)
    }
}

type Seat = { readonly buried: string; readonly plays: readonly string[] }

// Sets up a short hand in play, each seat from the dealer's left holding only `plays`, and plays
// the tricks in the order given. The cards named must be legal in that order.
export function playSetHand(
    session: TestSession,
    {
        turnedCard,
        seats,
        victoryPoints
    }: {
        readonly turnedCard: string
        readonly seats: readonly [Seat, Seat, Seat]
        readonly victoryPoints?: readonly [number, number, number]
    }
) {
    const order = session.hydrated().seats()
    session.edit((state) => {
        state.turnedCard = turnedCard
        for (const [index, playerId] of order.entries()) {
            const player = state.players.find((entry) => entry.playerId === playerId)
            const seat = seats[index]
            assertExists(player, `${playerId} is at the table`)
            assertExists(seat, `Seat ${index} has cards`)
            player.hand = [...seat.plays, seat.buried]
            player.handCount = player.hand.length
            player.victoryPoints = victoryPoints?.[index] ?? 0
        }
    })
    for (const [index, playerId] of order.entries()) {
        session.bury(playerId, seats[index]?.buried ?? '')
    }
    for (const _ of seats.flatMap((seat) => seat.plays)) {
        const playerId = session.activePlayerId()
        const trick = session.state.tricks.length
        session.play(playerId, seats[order.indexOf(playerId)]?.plays[trick] ?? '')
    }
    return order
}
