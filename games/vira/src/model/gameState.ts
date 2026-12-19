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
    CardIdSchema,
    Deck,
    Suit,
    SuitCategory,
    SuitSchema,
    suitCategory,
    suitOf
} from '../components/cards.js'
import {
    ContractBid,
    Contract,
    Exposure,
    StockUse,
    definitionOf,
    surrenderCategory,
    trumpsAllowed,
    type ContractDefinition
} from '../components/contracts.js'
import { Auction, AuctionRules, newAuction } from './auction.js'
import {
    isOutcomeSettled,
    outcomeOf,
    PinnarPerBet,
    pinnarRate,
    poolShares,
    settle,
    Settlement,
    surrenderOutcome
} from './payments.js'
import { HydratedViraPlayerState, ViraPlayerState } from './playerState.js'
import { CompletedTrick, legalPlays, Trick, trickWinner } from './tricks.js'

// Pagat: a packet of 4 to each player, then three rounds of 3.
const Packets: readonly number[] = [4, 3, 3, 3]
export const HandSize = 13

export type PinnarChange = Type.Static<typeof PinnarChange>
export const PinnarChange = Type.Object({
    playerId: Type.String(),
    pinnar: Type.Integer()
})

// One line of the score sheet.
export type HandRecord = Type.Static<typeof HandRecord>
export const HandRecord = Type.Object({
    deal: Type.Integer({ minimum: 1 }),
    declarerId: Type.String(),
    bid: ContractBid,
    trump: Type.Optional(SuitSchema),
    declarerTricks: Type.Integer({ minimum: 0 }),
    surrendered: Type.Boolean(),
    secondExchange: Type.Boolean(),
    settlement: Settlement,
    // Betar each player put into the pool before the declarer could take their winnings.
    antes: Type.Integer({ minimum: 0 }),
    // What the hand did to each balance, omköp and antes included.
    changes: Type.Array(PinnarChange),
    pool: Type.Integer({ minimum: 0 })
})

export type HandResult = Type.Static<typeof HandResult>
export const HandResult = Type.Object({
    record: HandRecord,
    // Pagat: cards left in the stock stay unseen until after the play.
    unusedStock: Type.Array(CardIdSchema),
    // After the last deal: the pinnar each player takes from the pool.
    poolShares: Type.Optional(Type.Array(PinnarChange))
})

export type ViraGameState = Type.Static<typeof ViraGameState>
export const ViraGameState = Type.Object({
    ...Type.Omit(GameState, ['players', 'machineState']).properties,
    players: Type.Array(ViraPlayerState),
    machineState: Type.Enum(MachineState),
    roundManager: RoundManager,
    totalDeals: Type.Integer({ minimum: 1 }),
    dealerId: Type.String(),
    // Its suit is Preference this hand.
    preferenceCard: CardIdSchema,
    stock: Visibility.protect(Type.Array(CardIdSchema), { policy: Visibility.Policy.HostOnly }),
    stockCount: Type.Integer({ minimum: 0 }),
    // Betar in the pool.
    pool: Type.Integer({ minimum: 0 }),
    auction: Auction,
    declarerId: Type.Optional(Type.String()),
    bid: Type.Optional(ContractBid),
    trump: Type.Optional(SuitSchema),
    // How many times the declarer has exchanged with the stock: omköp is the second.
    declarerExchanges: Type.Integer({ minimum: 0 }),
    // Opponents who have had their turn to exchange.
    exchangedIds: Type.Array(Type.String()),
    // The declarer whose hand lies face up.
    shownHandId: Type.Optional(Type.String()),
    // Opponents who see each other's hands.
    consultingIds: Type.Array(Type.String()),
    surrendered: Type.Boolean(),
    trick: Type.Optional(Trick),
    tricks: Type.Array(CompletedTrick),
    ledger: Type.Array(HandRecord)
})

export const ViraGameStateValidator = Compile(ViraGameState)
export const ViraProjectedState = Visibility.createProjectionSchema(ViraGameState)
export type ViraProjectedState = Type.Static<typeof ViraProjectedState>
const ViraProjectedStateValidator = Compile(ViraProjectedState)

export class HydratedViraGameState
    extends HydratableGameState<typeof ViraProjectedState, HydratedViraPlayerState>
    implements ViraProjectedState
{
    declare id: string
    declare gameId: string
    declare prng: PrngState
    declare activePlayerIds: string[]
    declare actionCount: number
    declare actionChecksum: number
    declare players: HydratedViraPlayerState[]
    declare turnManager: HydratedTurnManager
    declare roundManager: HydratedRoundManager
    declare machineState: MachineState
    declare result?: GameResult
    declare winningPlayerIds: string[]
    declare totalDeals: number
    declare dealerId: string
    declare preferenceCard: string
    declare stock?: string[]
    declare stockCount: number
    declare pool: number
    declare auction: Auction
    declare declarerId?: string
    declare bid?: ContractBid
    declare trump?: Suit
    declare declarerExchanges: number
    declare exchangedIds: string[]
    declare shownHandId?: string
    declare consultingIds: string[]
    declare surrendered: boolean
    declare trick?: Trick
    declare tricks: CompletedTrick[]
    declare ledger: HandRecord[]

    constructor(data: ViraProjectedState) {
        super(data, ViraProjectedStateValidator)
        this.players = data.players.map((player) => new HydratedViraPlayerState(player))
        this.roundManager = new HydratedRoundManager(data.roundManager)
    }

    player(playerId: string): HydratedViraPlayerState {
        return this.getPlayerState(playerId)
    }

    // Play runs clockwise in turn order, so the player after the dealer is on the dealer's left.
    forehandId(): string {
        return this.turnManager.nextPlayer(this.dealerId)
    }

    // The players from Forehand clockwise.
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

    // Each player puts one bet into the pool.
    ante() {
        for (const player of this.players) {
            player.balance -= PinnarPerBet
        }
        this.pool += this.players.length
    }

    dealHand(random: RandomFunction) {
        const deck = Deck.map((card) => card.id)
        shuffle(deck, random)
        const sparePack = Deck.map((card) => card.id)
        shuffle(sparePack, random)
        const [preferenceCard] = sparePack
        assertExists(preferenceCard, 'The spare pack has cards')
        this.preferenceCard = preferenceCard

        for (const player of this.players) {
            player.clearCards()
        }
        const seats = this.seats()
        let next = 0
        for (const packet of Packets) {
            for (const seat of seats) {
                this.player(seat).takeIntoHand(deck.slice(next, next + packet))
                next += packet
            }
        }
        this.stock = deck.slice(next)
        this.stockCount = this.stock.length

        this.auction = newAuction(this.forehandId())
        this.declarerId = undefined
        this.bid = undefined
        this.trump = undefined
        this.declarerExchanges = 0
        this.exchangedIds = []
        this.shownHandId = undefined
        this.consultingIds = []
        this.surrendered = false
        this.trick = undefined
        this.tricks = []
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

    preference(): Suit {
        return suitOf(this.preferenceCard)
    }

    auctionRules(): AuctionRules {
        return new AuctionRules(this.auction, this.seats())
    }

    closeAuction() {
        const { playerId, bid } = this.auctionRules().winner()
        this.declarerId = playerId
        this.bid = bid
    }

    currentDeclarerId(): string {
        assertExists(this.declarerId, 'No declarer yet')
        return this.declarerId
    }

    currentBid(): ContractBid {
        assertExists(this.bid, 'No contract yet')
        return this.bid
    }

    definition(): ContractDefinition {
        return definitionOf(this.currentBid().contract)
    }

    isDeclarer(playerId: string): boolean {
        return playerId === this.declarerId
    }

    // From the declarer's left, the order the opponents exchange in.
    opponentIds(): string[] {
        const declarerId = this.currentDeclarerId()
        const left = this.turnManager.nextPlayer(declarerId)
        return [left, this.turnManager.nextPlayer(left)]
    }

    trumpChoices(): Suit[] {
        const colour = this.currentBid().colour
        assertExists(colour, 'Only a suit contract has trumps')
        return trumpsAllowed(colour, this.preference())
    }

    nameTrump(playerId: string, suit: Suit) {
        assert(this.isDeclarer(playerId), `${playerId} is not the declarer`)
        assert(this.trump === undefined, 'Trumps are already named')
        assert(this.trumpChoices().includes(suit), `${suit} may not be trumps`)
        this.trump = suit
    }

    // Vira: the declarer picks up the whole stock.
    takeStock() {
        const stock = this.knownStock()
        this.player(this.currentDeclarerId()).takeIntoHand(stock)
        this.stock = []
        this.stockCount = 0
    }

    // The cards the declarer plays with.
    declarerHandSize(): number {
        const definition = this.definition()
        return definition.kind === 'misar' ? definition.cards : HandSize
    }

    // Down to the declarer's playing hand: 13 after picking up the stock in vira, one card in
    // petite misär.
    discardsDue(): number {
        return this.player(this.currentDeclarerId()).handCount - this.declarerHandSize()
    }

    discard(playerId: string, cardIds: readonly string[]) {
        assert(this.isDeclarer(playerId), `${playerId} is not the declarer`)
        assert(cardIds.length === this.discardsDue(), `Discard ${this.discardsDue()} cards`)
        this.player(playerId).discard(cardIds)
    }

    // The declarer exchanges in begär and the spel, the second time (omköp) at least one card.
    mayDeclarerExchange(): boolean {
        return (
            this.definition().stock === StockUse.Purchase &&
            this.declarerExchanges < 2 &&
            (this.declarerExchanges === 0 || this.stockCount > 0)
        )
    }

    exchangeLimits(playerId: string): { min: number; max: number } {
        const omkop = this.isDeclarer(playerId) && this.declarerExchanges === 1
        return { min: omkop ? 1 : 0, max: this.stockCount }
    }

    // Returns the cards drawn, and before omköp the pinnar the declarer pays each opponent.
    exchange(
        playerId: string,
        cardIds: readonly string[]
    ): { drawn: string[]; omkopPinnar?: number } {
        const { min, max } = this.exchangeLimits(playerId)
        assert(
            cardIds.length >= min && cardIds.length <= max,
            `Exchange between ${min} and ${max} cards`
        )
        let omkopPinnar: number | undefined
        if (this.isDeclarer(playerId)) {
            assert(this.mayDeclarerExchange(), 'The declarer may not exchange')
            if (this.declarerExchanges === 1) {
                omkopPinnar = pinnarRate(this.definition(), this.trumpCategory())
                this.payOpponents(-omkopPinnar)
            }
            this.declarerExchanges += 1
        } else {
            assert(playerId === this.nextExchangerId(), `${playerId} may not exchange now`)
            this.exchangedIds.push(playerId)
        }
        const player = this.player(playerId)
        player.discard(cardIds)
        const stock = this.knownStock()
        const drawn = stock.splice(0, cardIds.length)
        this.stockCount = stock.length
        player.takeIntoHand(drawn)
        return omkopPinnar === undefined ? { drawn } : { drawn, omkopPinnar }
    }

    // The opponents exchange only when the declarer leaves them part of the stock.
    nextExchangerId(): string | undefined {
        if (this.definition().stock === StockUse.WholeStock || this.stockCount === 0) {
            return undefined
        }
        return this.opponentIds().find((playerId) => !this.exchangedIds.includes(playerId))
    }

    exposure(): Exposure {
        const definition = this.definition()
        return definition.kind === 'misar' ? definition.exposure : Exposure.Closed
    }

    // Returns the cards laid face up.
    showDeclarerHand(): string[] {
        const declarerId = this.currentDeclarerId()
        this.shownHandId = declarerId
        if (this.currentBid().contract === Contract.SoloGrandeMisarOuverteRoyale) {
            this.consultingIds = this.opponentIds()
        }
        return [...this.player(declarerId).knownHand()]
    }

    // A contract the declarer does not exchange in can be surrendered whenever they choose.
    maySurrenderAnyTime(playerId: string): boolean {
        return this.isDeclarer(playerId) && this.definition().stock === StockUse.OpponentsOnly
    }

    surrender(playerId: string) {
        assert(this.isDeclarer(playerId), `${playerId} is not the declarer`)
        this.surrendered = true
        this.trick = undefined
    }

    startPlay() {
        this.trick = { leaderId: this.forehandId(), plays: [] }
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
        if (this.trick === undefined || playerId !== this.nextToPlay()) {
            return []
        }
        return legalPlays(this.player(playerId).knownHand(), this.currentTrick().plays)
    }

    // Returns the trick's winner once it is complete.
    playCard(playerId: string, cardId: string): { trickWinnerId?: string } {
        assert(this.legalPlays(playerId).includes(cardId), `${playerId} cannot play ${cardId}`)
        const trick = this.currentTrick()
        this.player(playerId).removeFromHand(cardId)
        trick.plays.push({ playerId, cardId })
        if (trick.plays.length < this.players.length) {
            return {}
        }
        const winnerId = trickWinner(trick.plays, this.trump)
        this.tricks.push({ plays: trick.plays, winnerId })
        this.trick = this.isHandOver() ? undefined : { leaderId: winnerId, plays: [] }
        return { trickWinnerId: winnerId }
    }

    declarerTricks(): number {
        return this.tricks.filter((trick) => trick.winnerId === this.declarerId).length
    }

    isHandOver(): boolean {
        if (this.surrendered) {
            return true
        }
        const tricksLeft = this.declarerHandSize() - this.tricks.length
        return isOutcomeSettled(this.definition(), this.declarerTricks(), tricksLeft)
    }

    endHand(): HandResult {
        assert(this.isHandOver(), 'The hand is not over')
        const declarerId = this.currentDeclarerId()
        const bid = this.currentBid()
        const definition = this.definition()
        const before = this.balances()
        const outcome = this.surrendered
            ? surrenderOutcome(definition)
            : outcomeOf(definition, this.declarerTricks())
        const settlement = settle(
            definition,
            outcome,
            this.settlementCategory(),
            this.declarerExchanges === 2
        )
        const antes = this.payPool(settlement.poolBetar)
        this.payOpponents(settlement.pinnarPerOpponent)
        const record: HandRecord = {
            deal: this.dealNumber(),
            declarerId,
            bid,
            ...(this.trump === undefined ? {} : { trump: this.trump }),
            declarerTricks: this.declarerTricks(),
            surrendered: this.surrendered,
            secondExchange: this.declarerExchanges === 2,
            settlement,
            antes,
            changes: this.players.map((player) => ({
                playerId: player.playerId,
                pinnar:
                    player.balance -
                    (before.get(player.playerId) ?? 0) +
                    this.omkopChange(player.playerId)
            })),
            pool: this.pool
        }
        this.ledger.push(record)
        const unusedStock = this.knownStock().splice(0)
        this.stockCount = 0
        this.roundManager.endRound(this.actionCount)
        return {
            record,
            unusedStock,
            ...(this.isLastDeal() ? { poolShares: this.sharePool() } : {})
        }
    }

    leadingPlayerIds(): string[] {
        const best = Math.max(...this.players.map((player) => player.balance))
        return this.players
            .filter((player) => player.balance === best)
            .map((player) => player.playerId)
    }

    // What paying for omköp did to a player's balance earlier in the hand.
    private omkopChange(playerId: string): number {
        if (this.declarerExchanges < 2) {
            return 0
        }
        const rate = pinnarRate(this.definition(), this.trumpCategory())
        return this.isDeclarer(playerId) ? -rate * this.opponentIds().length : rate
    }

    private knownStock(): string[] {
        assertExists(this.stock, 'The stock is hidden')
        return this.stock
    }

    private balances(): Map<string, number> {
        return new Map(this.players.map((player) => [player.playerId, player.balance]))
    }

    private trumpCategory(): SuitCategory {
        assertExists(this.trump, 'Trumps are named')
        return suitCategory(this.trump, this.preference())
    }

    // Pinnar for a surrendered solo follow its bid; otherwise the trumps played, or Common in misär.
    private settlementCategory(): SuitCategory {
        const definition = this.definition()
        if (definition.kind === 'misar') {
            return SuitCategory.Common
        }
        if (this.surrendered && definition.stock === StockUse.OpponentsOnly) {
            return surrenderCategory(this.currentBid().colour)
        }
        return this.trumpCategory()
    }

    // Each opponent pays the declarer `pinnar`; a negative amount the declarer pays each opponent.
    private payOpponents(pinnar: number) {
        const declarer = this.player(this.currentDeclarerId())
        for (const opponentId of this.opponentIds()) {
            this.player(opponentId).balance -= pinnar
            declarer.balance += pinnar
        }
    }

    // The declarer takes `betar` from the pool, or pays them in when negative. Helmfrid: when the
    // pool cannot pay a winner, everyone antes again first. Returns the number of antes.
    private payPool(betar: number): number {
        let antes = 0
        while (this.pool < betar) {
            this.ante()
            antes += 1
        }
        this.pool -= betar
        this.player(this.currentDeclarerId()).balance += betar * PinnarPerBet
        return antes
    }

    private sharePool(): { playerId: string; pinnar: number }[] {
        const shares = poolShares(
            this.pool,
            this.seats().map((playerId) => ({
                playerId,
                balance: this.player(playerId).balance
            }))
        )
        this.pool = 0
        return this.players.map((player) => {
            const pinnar = shares[player.playerId] ?? 0
            player.balance += pinnar
            return { playerId: player.playerId, pinnar }
        })
    }
}
