import {
    assert,
    assertExists,
    GameState,
    HydratableGameState,
    HydratedRoundManager,
    HydratedTurnManager,
    PrngState,
    RoundManager,
    shuffle,
    Visibility,
    type GameResult,
    type RandomFunction
} from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { MachineState } from '../definition/states.js'
import {
    cardPoints,
    Deck,
    LastTrickPoints,
    pointsOf,
    SuitSchema,
    type Suit
} from '../components/cards.js'
import { PlayerHandScore, scoreHand, ScoringRuleSchema, type Pile } from './handScoring.js'
import { HydratedMittlereJassPlayerState, MittlereJassPlayerState } from './playerState.js'
import {
    CompletedTrick,
    legalPlays,
    Trick,
    trickWinner,
    TricksPerHand,
    trumpSetBy
} from './tricks.js'

const PacketSize = 3

export type HandResult = Type.Static<typeof HandResult>
export const HandResult = Type.Object({
    trump: Type.Optional(SuitSchema),
    rule: ScoringRuleSchema,
    players: Type.Array(PlayerHandScore)
})

export type MittlereJassGameState = Type.Static<typeof MittlereJassGameState>
export const MittlereJassGameState = Type.Object({
    ...Type.Omit(GameState, ['players', 'machineState']).properties,
    players: Type.Array(MittlereJassPlayerState),
    machineState: Type.Enum(MachineState),
    roundManager: RoundManager,
    totalDeals: Type.Integer({ minimum: 1 }),
    dealerId: Type.String(),
    trump: Type.Optional(SuitSchema),
    trick: Type.Optional(Trick),
    tricks: Type.Array(CompletedTrick)
})

export const MittlereJassGameStateValidator = Compile(MittlereJassGameState)
export const MittlereJassProjectedState = Visibility.createProjectionSchema(MittlereJassGameState)
export type MittlereJassProjectedState = Type.Static<typeof MittlereJassProjectedState>
const MittlereJassProjectedStateValidator = Compile(MittlereJassProjectedState)

export class HydratedMittlereJassGameState
    extends HydratableGameState<typeof MittlereJassProjectedState, HydratedMittlereJassPlayerState>
    implements MittlereJassProjectedState
{
    declare id: string
    declare gameId: string
    declare prng: PrngState
    declare activePlayerIds: string[]
    declare actionCount: number
    declare actionChecksum: number
    declare players: HydratedMittlereJassPlayerState[]
    declare turnManager: HydratedTurnManager
    declare roundManager: HydratedRoundManager
    declare machineState: MachineState
    declare result?: GameResult
    declare winningPlayerIds: string[]
    declare totalDeals: number
    declare dealerId: string
    declare trump?: Suit
    declare trick?: Trick
    declare tricks: CompletedTrick[]

    constructor(data: MittlereJassProjectedState) {
        super(data, MittlereJassProjectedStateValidator)
        this.players = data.players.map((player) => new HydratedMittlereJassPlayerState(player))
        this.roundManager = new HydratedRoundManager(data.roundManager)
    }

    player(playerId: string): HydratedMittlereJassPlayerState {
        return this.getPlayerState(playerId)
    }

    // Play runs clockwise in turn order, so the player after the dealer is on the dealer's left.
    forehandId(): string {
        return this.turnManager.nextPlayer(this.dealerId)
    }

    seats(): string[] {
        const order = this.turnManager.turnOrder
        const start = order.indexOf(this.forehandId())
        return [...order.slice(start), ...order.slice(0, start)]
    }

    beginTurn(playerId: string) {
        this.turnManager.startTurn(playerId, this.actionCount)
        this.activePlayerIds = [playerId]
    }

    finishTurn() {
        this.turnManager.endTurn(this.actionCount)
        this.activePlayerIds = []
    }

    // Packets of three, one to each player in turn from the dealer's left, until the pack is dealt.
    dealHand(random: RandomFunction) {
        const deck = Deck.map((card) => card.id)
        shuffle(deck, random)
        const seats = this.seats()
        for (const player of this.players) {
            player.clearHand()
        }
        for (let start = 0; start < deck.length; start += PacketSize) {
            const seat = seats[(start / PacketSize) % seats.length]
            assertExists(seat, 'Every packet has a seat')
            this.player(seat).takeIntoHand(deck.slice(start, start + PacketSize))
        }
        this.trump = undefined
        this.tricks = []
        this.trick = { leaderId: this.forehandId(), plays: [] }
        this.roundManager.startRound(this.actionCount)
    }

    nextDealer() {
        this.dealerId = this.forehandId()
    }

    dealNumber(): number {
        return this.roundManager.series.length
    }

    isLastDeal(): boolean {
        return this.dealNumber() >= this.totalDeals
    }

    currentTrick(): Trick {
        assertExists(this.trick, 'No trick is in play')
        return this.trick
    }

    nextToPlay(): string {
        const trick = this.currentTrick()
        const last = trick.plays.at(-1)
        return last === undefined ? trick.leaderId : this.turnManager.nextPlayer(last.playerId)
    }

    legalPlays(playerId: string): string[] {
        if (playerId !== this.nextToPlay()) {
            return []
        }
        return legalPlays(this.player(playerId).knownHand(), this.currentTrick().plays, this.trump)
    }

    // Returns the suit the card made trump, if it did, and the trick's winner once it is complete.
    playCard(playerId: string, cardId: string): { trumpSet?: Suit; trickWinnerId?: string } {
        assert(this.legalPlays(playerId).includes(cardId), `${playerId} cannot play ${cardId}`)
        const trick = this.currentTrick()
        const trumpSet = trumpSetBy(trick.plays, cardId, this.trump)
        if (trumpSet !== undefined) {
            this.trump = trumpSet
        }
        this.player(playerId).removeFromHand(cardId)
        trick.plays.push({ playerId, cardId })
        const trumpResult = trumpSet === undefined ? {} : { trumpSet }
        if (trick.plays.length < this.players.length) {
            return trumpResult
        }
        const winnerId = trickWinner(trick.plays, this.trump)
        this.tricks.push({ plays: trick.plays, winnerId })
        this.trick = this.isHandOver() ? undefined : { leaderId: winnerId, plays: [] }
        return { ...trumpResult, trickWinnerId: winnerId }
    }

    isHandOver(): boolean {
        return this.tricks.length === TricksPerHand
    }

    piles(): Pile[] {
        const lastWinnerId = this.tricks.at(-1)?.winnerId
        return this.seats().map((playerId) => {
            const won = this.tricks.filter((trick) => trick.winnerId === playerId)
            const cardIds = won.flatMap((trick) => trick.plays.map((play) => play.cardId))
            const lastTrick = playerId === lastWinnerId
            return {
                playerId,
                tricks: won.length,
                points: pointsOf(cardIds, this.trump) + (lastTrick ? LastTrickPoints : 0),
                pointCards: cardIds.filter((id) => cardPoints(id, this.trump) > 0),
                lastTrick
            }
        })
    }

    endHand(): HandResult {
        assert(this.isHandOver(), 'The hand is not over')
        const { rule, players } = scoreHand(this.piles(), TricksPerHand)
        for (const result of players) {
            const player = this.player(result.playerId)
            player.sticks += result.sticks
            player.potatoes += result.potatoes
        }
        this.roundManager.endRound(this.actionCount)
        return { ...(this.trump === undefined ? {} : { trump: this.trump }), rule, players }
    }

    leadingPlayerIds(): string[] {
        const best = Math.max(...this.players.map((player) => player.score()))
        return this.players
            .filter((player) => player.score() === best)
            .map((player) => player.playerId)
    }
}
