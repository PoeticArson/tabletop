import { dealPackets, packetForEach } from '@tabletop/card-games'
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
import {
    CardIdSchema,
    counterpartOf,
    GuggitalerPoints,
    KingOfStars,
    LastTrickPoints,
    modeTurnedBy,
    Pack,
    pointsOf,
    RevaluedCard,
    Suit,
    suitOf,
    trumpOf,
    type CardValues,
    type PlayMode
} from '../components/cards.js'
import {
    BustScoreSchema,
    Character,
    CharacterSchema,
    DevaluedSuitSchema,
    HotPotatoCard,
    JackpotCardSchema,
    type JackpotCard,
    MostReversals,
    PlayDirection,
    PlayDirectionSchema,
    powersIn,
    PowerWindow,
    ScoreSchema,
    type DevaluedSuit
} from '../components/characters.js'
import { MachineState } from '../definition/states.js'
import {
    CosmicEidexPlayerState,
    HydratedCosmicEidexPlayerState,
    type SeenCards
} from './playerState.js'
import { CompletedTrick, legalPlays, Trick, trickWinner, type TrickPlay } from './tricks.js'
import {
    awardHand,
    FinishLine,
    HandAwards,
    PointBeforeWinning,
    WinningPoints
} from './victoryPoints.js'

const PacketSize = 4
const PacketsEach = 3

// The powers still to be offered in a window, the first of them to its owner now.
export type PowerTurn = Type.Static<typeof PowerTurn>
export const PowerTurn = Type.Object({
    window: Type.Enum(PowerWindow),
    waiting: Type.Array(CharacterSchema, { minItems: 1 }),
    // The Trader has been asked in this window, and nothing has changed since: she is not asked
    // twice about the same position.
    traderAsked: Type.Boolean(),
    // The player the Trader has offered a trade to, and those who have refused one in this window.
    offeredTo: Type.Optional(Type.String()),
    refusedBy: Type.Array(Type.String()),
    // Who has given the Tea Party a card, until she has picked them up and gives her own.
    givenBy: Type.Optional(Type.Array(Type.String())),
    receivedGifts: Type.Optional(Type.Literal(true))
})

// The second and third cards from the bottom, second first, which lie face down before the player
// who holds that hand until the Trumphator has decided.
export type FaceDownCards = Type.Static<typeof FaceDownCards>
export const FaceDownCards = Type.Object({
    holderId: Type.String(),
    cardIds: Visibility.protect(Type.Array(CardIdSchema), { policy: Visibility.Policy.HostOnly }),
    count: Type.Integer({ minimum: 1 })
})

export type JackpotState = Type.Static<typeof JackpotState>
export const JackpotState = Type.Object({
    // The card that wins the jackpot.
    cardId: JackpotCardSchema,
    // The declarer, whose buried card lies in it.
    playerId: Type.String(),
    winnerId: Type.Optional(Type.String())
})

export type PlayerHandResult = Type.Static<typeof PlayerHandResult>
export const PlayerHandResult = Type.Object({
    playerId: Type.String(),
    tricks: Type.Integer({ minimum: 0 }),
    // The buried card, turned up once the hand is over.
    buried: CardIdSchema,
    // The cards won in tricks, in the order they were played.
    won: Type.Array(CardIdSchema),
    lastTrick: Type.Boolean(),
    points: Type.Integer({ minimum: 0 }),
    // Victory points before this hand and after it.
    before: Type.Integer({ minimum: 0 }),
    after: Type.Integer({ minimum: 0 })
})

export type JackpotResult = Type.Static<typeof JackpotResult>
export const JackpotResult = Type.Object({
    ...JackpotState.properties,
    // The cards of the tricks that went to it, and what they are worth with the buried card.
    cards: Type.Array(CardIdSchema),
    points: Type.Integer({ minimum: 0 })
})

export type PredictionResult = Type.Static<typeof PredictionResult>
export const PredictionResult = Type.Object({
    playerId: Type.String(),
    announced: ScoreSchema,
    // Their ordinary score, whatever else the hand was judged by.
    scored: Type.Integer({ minimum: 0 })
})

export type HandResult = Type.Static<typeof HandResult>
export const HandResult = Type.Object({
    dealerId: Type.String(),
    turnedCard: CardIdSchema,
    players: Type.Array(PlayerHandResult),
    bustScore: Type.Optional(BustScoreSchema),
    hotPotatoTakerId: Type.Optional(Type.String()),
    jackpot: Type.Optional(JackpotResult),
    prediction: Type.Optional(PredictionResult),
    guggitaler: Type.Optional(Type.Literal(true)),
    devalued: Type.Optional(DevaluedSuitSchema),
    // Cards were left unplayed, as nothing could change how the hand paid.
    endedEarly: Type.Optional(Type.Literal(true)),
    ...Type.Omit(HandAwards, ['awards']).properties
})

export type CosmicEidexGameState = Type.Static<typeof CosmicEidexGameState>
export const CosmicEidexGameState = Type.Object({
    ...Type.Omit(GameState, ['players', 'machineState']).properties,
    players: Type.Array(CosmicEidexPlayerState),
    machineState: Type.Enum(MachineState),
    roundManager: RoundManager,
    dealerId: Type.String(),
    // The last card dealt, shown to the table, which decides how the hand is played. It goes into
    // the dealer's hand like the rest. The Trumphator may have turned another in its place.
    turnedCard: CardIdSchema,
    // Who holds the turned card while the table can still tell.
    turnedCardHolderId: Type.Optional(Type.String()),
    faceDown: Type.Optional(FaceDownCards),
    power: Type.Optional(PowerTurn),
    // The Trader has swapped hands since the last trick, or stopped being asked for this hand.
    traded: Type.Optional(Type.Literal(true)),
    tradesOver: Type.Optional(Type.Literal(true)),
    hotPotato: Type.Optional(Type.Literal(true)),
    // The score at which a player goes bust, when the Speed Trap has set it.
    bustScore: Type.Optional(BustScoreSchema),
    jackpot: Type.Optional(JackpotState),
    // The Laser has drawn the others' buried cards, and draws the first lead too.
    laserFired: Type.Optional(Type.Literal(true)),
    // The Seer has seen what the others buried, and buries now.
    seerLooked: Type.Optional(Type.Literal(true)),
    // The score the Predictor means to hit.
    prediction: Type.Optional(ScoreSchema),
    revalued: Type.Optional(RevaluedCard),
    guggitaler: Type.Optional(Type.Literal(true)),
    direction: Type.Optional(PlayDirectionSchema),
    // How often the Compass has turned the play round since the first trick.
    reversals: Type.Optional(Type.Integer({ minimum: 1, maximum: MostReversals })),
    reversalsOver: Type.Optional(Type.Literal(true)),
    devalued: Type.Optional(DevaluedSuitSchema),
    trick: Type.Optional(Trick),
    tricks: Type.Array(CompletedTrick)
})

export const CosmicEidexGameStateValidator = Compile(CosmicEidexGameState)
export const CosmicEidexProjectedState = Visibility.createProjectionSchema(CosmicEidexGameState)
export type CosmicEidexProjectedState = Type.Static<typeof CosmicEidexProjectedState>
const CosmicEidexProjectedStateValidator = Compile(CosmicEidexProjectedState)

export class HydratedCosmicEidexGameState
    extends HydratableGameState<typeof CosmicEidexProjectedState, HydratedCosmicEidexPlayerState>
    implements CosmicEidexProjectedState
{
    declare id: string
    declare gameId: string
    declare prng: PrngState
    declare activePlayerIds: string[]
    declare actionCount: number
    declare actionChecksum: number
    declare players: HydratedCosmicEidexPlayerState[]
    declare turnManager: HydratedTurnManager
    declare roundManager: HydratedRoundManager
    declare machineState: MachineState
    declare result?: GameResult
    declare winningPlayerIds: string[]
    declare dealerId: string
    declare turnedCard: string
    declare turnedCardHolderId?: string
    declare faceDown?: Type.Static<typeof CosmicEidexProjectedState>['faceDown']
    declare power?: PowerTurn
    declare traded?: true
    declare tradesOver?: true
    declare hotPotato?: true
    declare bustScore?: number
    declare jackpot?: JackpotState
    declare laserFired?: true
    declare seerLooked?: true
    declare prediction?: number
    declare revalued?: RevaluedCard
    declare guggitaler?: true
    declare direction?: PlayDirection
    declare reversals?: number
    declare reversalsOver?: true
    declare devalued?: DevaluedSuit
    declare trick?: Trick
    declare tricks: CompletedTrick[]

    constructor(data: CosmicEidexProjectedState) {
        super(data, CosmicEidexProjectedStateValidator)
        this.players = data.players.map((player) => new HydratedCosmicEidexPlayerState(player))
        this.roundManager = new HydratedRoundManager(data.roundManager)
    }

    player(playerId: string): HydratedCosmicEidexPlayerState {
        return this.getPlayerState(playerId)
    }

    // The player on the dealer's left receives the first packet and leads the first trick.
    forehandId(): string {
        return this.turnManager.nextPlayer(this.dealerId)
    }

    // The players in turn order, from the dealer's left to the dealer.
    seats(): string[] {
        const order = this.turnManager.turnOrder
        const start = order.indexOf(this.forehandId())
        return [...order.slice(start), ...order.slice(0, start)]
    }

    handNumber(): number {
        return this.roundManager.series.length
    }

    mode(): PlayMode {
        return modeTurnedBy(this.turnedCard)
    }

    dealHand(random: RandomFunction) {
        const cardIds = Pack.cards.map((card) => card.id)
        shuffle(cardIds, random)
        for (const player of this.players) {
            player.beginHand()
        }
        const round = packetForEach(this.seats(), PacketSize)
        const schedule = Array.from({ length: PacketsEach }, () => round).flat()
        for (const packet of dealPackets(cardIds, schedule).packets) {
            this.player(packet.to).takeIntoHand(packet.cardIds)
        }
        const [third, second, turnedCard] = cardIds.slice(-3)
        assert(third && second && turnedCard, 'The pack has a last card')
        this.turnedCard = turnedCard
        this.turnedCardHolderId = this.dealerId
        this.trick = undefined
        this.tricks = []
        this.clearPowers()
        if (this.ownerOf(Character.Trumphator) !== undefined) {
            this.player(this.dealerId).removeFromHand(second)
            this.player(this.dealerId).removeFromHand(third)
            this.faceDown = { holderId: this.dealerId, cardIds: [second, third], count: 2 }
        }
        this.roundManager.startRound(this.actionCount)
        this.openPowers(PowerWindow.Dealt)
    }

    private clearPowers() {
        delete this.faceDown
        delete this.power
        delete this.traded
        delete this.tradesOver
        delete this.hotPotato
        delete this.bustScore
        delete this.jackpot
        delete this.laserFired
        delete this.seerLooked
        delete this.prediction
        delete this.revalued
        delete this.guggitaler
        delete this.direction
        delete this.reversals
        delete this.reversalsOver
        delete this.devalued
    }

    ownerOf(character: Character): string | undefined {
        return this.players.find((player) => player.character === character)?.playerId
    }

    private plays(character: Character): boolean {
        return this.ownerOf(character) !== undefined
    }

    // What the hand has come to, once an action has been carried out.
    phase(): MachineState {
        if (this.power) {
            return this.power.givenBy?.length === this.players.length - 1
                ? MachineState.ReceivingCards
                : MachineState.UsingPowers
        }
        if (this.unburied().length > 0) {
            return this.seerIsToLook() ? MachineState.LookingAtBuriedCards : MachineState.Burying
        }
        if (this.isHandOver()) {
            return MachineState.EndingHand
        }
        return this.leadIsSettled() && this.isBeforeFirstCard()
            ? MachineState.LeadingFirstCard
            : MachineState.Playing
    }

    private isBeforeFirstCard(): boolean {
        return this.tricks.length === 0 && !this.trick?.plays.length
    }

    // Offers a window's powers to their owners.
    openPowers(window: PowerWindow) {
        const inPlay = this.players.flatMap((player) => player.character ?? [])
        this.offerPowers({
            window,
            waiting: powersIn(window, inPlay),
            traderAsked: false,
            refusedBy: []
        })
    }

    // Keeps the powers from the first one its owner could use now. The burying starts once none is
    // left of those before it.
    private offerPowers(turn: PowerTurn) {
        const next = turn.waiting.findIndex((character) => this.isOffered(character, turn))
        if (next < 0) {
            delete this.power
            if (turn.window === PowerWindow.Dealt) {
                this.openPowers(PowerWindow.Burying)
            }
        } else {
            this.power = { ...turn, waiting: turn.waiting.slice(next) }
        }
    }

    // Judged by what the whole table can see, so a wait gives nothing away.
    private isOffered(character: Character, turn: PowerTurn): boolean {
        switch (character) {
            case Character.Trader:
                return (
                    !this.traded &&
                    !this.tradesOver &&
                    !turn.traderAsked &&
                    !this.hasShownLead(this.ownerOf(character), turn)
                )
            case Character.HotPotato:
                return this.mayDeclareHotPotato()
            case Character.Compass:
                return !this.reversalsOver && (this.reversals ?? 0) < MostReversals
            default:
                return true
        }
    }

    private mayDeclareHotPotato(): boolean {
        const near = this.players.filter((player) => player.victoryPoints >= PointBeforeWinning)
        return trumpOf(this.mode()) !== Suit.Ravens && near.length < 2
    }

    currentPower(): { character: Character; turn: PowerTurn } {
        const character = this.power?.waiting[0]
        assert(this.power !== undefined && character !== undefined, 'No power is on offer')
        return { character, turn: this.power }
    }

    // Who has to decide on a power now: its owner, the player offered a trade, or those who have yet
    // to give the Tea Party a card.
    playersToDecide(): string[] {
        const { character, turn } = this.currentPower()
        const ownerId = this.ownerOf(character)
        assertExists(ownerId, `${character} is at the table`)
        if (character === Character.TeaParty && !turn.receivedGifts) {
            return this.others(ownerId).filter((id) => !turn.givenBy?.includes(id))
        }
        return [turn.offeredTo ?? ownerId]
    }

    // Everyone the game waits for.
    playersToAct(): string[] {
        switch (this.phase()) {
            case MachineState.UsingPowers:
                return this.playersToDecide()
            case MachineState.Burying:
                return this.playersToBury()
            default:
                return []
        }
    }

    private others(playerId: string): string[] {
        return this.seats().filter((id) => id !== playerId)
    }

    private assertDeciding(playerId: string, character: Character): PowerTurn {
        const { character: current, turn } = this.currentPower()
        assert(
            current === character && this.playersToDecide().includes(playerId),
            `${playerId} cannot use ${character} now`
        )
        return turn
    }

    private finishPower(used: boolean) {
        const { character, turn } = this.currentPower()
        if (character === Character.Trumphator) {
            this.takeUpFaceDownCards()
        }
        this.offerPowers({
            window: turn.window,
            waiting: turn.waiting.slice(1),
            traderAsked: character === Character.Trader || (turn.traderAsked && !used),
            refusedBy: []
        })
    }

    private takeUpFaceDownCards() {
        if (this.faceDown) {
            const { holderId, cardIds } = this.faceDown
            assertExists(cardIds, 'The cards lie face down')
            this.player(holderId).takeIntoHand(cardIds)
            delete this.faceDown
        }
    }

    passPower(
        playerId: string,
        { restOfHand, revealsInfo }: { restOfHand?: true; revealsInfo?: true }
    ) {
        const { character } = this.currentPower()
        this.assertDeciding(playerId, character)
        assert(
            (character === Character.Trumphator) === (revealsInfo === true),
            'The Trumphator’s pass reveals the face-down cards, and no other does'
        )
        if (restOfHand) {
            assert(
                character === Character.Trader || character === Character.Compass,
                'Only the Trader and the Compass are asked again'
            )
            if (character === Character.Trader) {
                this.tradesOver = true
            } else {
                this.reversalsOver = true
            }
        }
        this.finishPower(false)
    }

    // The players the Trader may still offer a trade to.
    tradePartners(): string[] {
        const { character, turn } = this.currentPower()
        const traderId = this.ownerOf(Character.Trader)
        return character !== Character.Trader || turn.offeredTo !== undefined
            ? []
            : this.players
                  .map((player) => player.playerId)
                  .filter(
                      (id) =>
                          id !== traderId &&
                          !turn.refusedBy.includes(id) &&
                          !this.hasShownLead(id, turn)
                  )
    }

    // A lead shown to the Seer has begun to be played, so that hand cannot be traded before it is.
    private hasShownLead(playerId: string | undefined, turn: PowerTurn): boolean {
        return (
            turn.window === PowerWindow.Buried &&
            playerId === this.forehandId() &&
            this.leadIsShown()
        )
    }

    offerTrade(playerId: string, toId: string) {
        const turn = this.assertDeciding(playerId, Character.Trader)
        assert(this.tradePartners().includes(toId), `${toId} cannot be offered a trade`)
        this.power = { ...turn, offeredTo: toId }
    }

    acceptTrade(playerId: string): { traderId: string } {
        const { traderId } = this.answeredTrade(playerId)
        this.player(traderId).swapHandsWith(this.player(playerId))
        const swapped = (id: string) =>
            id === traderId ? playerId : id === playerId ? traderId : id
        const { faceDown } = this
        if (faceDown) {
            this.faceDown = { ...faceDown, holderId: swapped(faceDown.holderId) }
        }
        if (this.turnedCardHolderId !== undefined) {
            this.turnedCardHolderId = swapped(this.turnedCardHolderId)
        }
        this.traded = true
        this.finishPower(true)
        return { traderId }
    }

    refuseTrade(playerId: string) {
        const { turn } = this.answeredTrade(playerId)
        const { offeredTo: _, ...open } = turn
        this.power = { ...open, refusedBy: [...turn.refusedBy, playerId] }
        if (this.tradePartners().length === 0) {
            this.finishPower(false)
        }
    }

    private answeredTrade(playerId: string): { traderId: string; turn: PowerTurn } {
        const { turn } = this.currentPower()
        assert(turn.offeredTo === playerId, `${playerId} was offered no trade`)
        const traderId = this.ownerOf(Character.Trader)
        assertExists(traderId, 'The Trader is at the table')
        return { traderId, turn }
    }

    changeTrumps(playerId: string): { turned: string[] } {
        this.assertDeciding(playerId, Character.Trumphator)
        const [second, third] = this.faceDown?.cardIds ?? []
        assertExists(second, 'The second card from the bottom lies face down')
        const changes = modeTurnedBy(second) !== this.mode()
        const turned = changes || third === undefined ? [second] : [second, third]
        this.turnedCard = turned.at(-1) ?? second
        this.turnedCardHolderId = this.faceDown?.holderId ?? this.dealerId
        this.finishPower(true)
        return { turned }
    }

    // A Trumphator who holds the face-down cards may look at the third before deciding.
    mayPickUpCard(playerId: string): boolean {
        return (
            this.currentPower().character === Character.Trumphator &&
            this.playersToDecide().includes(playerId) &&
            this.faceDown?.holderId === playerId &&
            this.faceDown.count === 2
        )
    }

    pickUpCard(playerId: string) {
        assert(this.mayPickUpCard(playerId), `${playerId} cannot pick up the third card`)
        const [second, third] = this.faceDown?.cardIds ?? []
        assert(second && third, 'Two cards lie face down')
        this.player(playerId).takeIntoHand([third])
        this.faceDown = { holderId: playerId, cardIds: [second], count: 1 }
    }

    stealTurnedCard(
        thiefId: string,
        givenCardId: string
    ): { victimId: string; stolenCardId: string } {
        this.assertDeciding(thiefId, Character.Thief)
        const victimId = this.turnedCardHolderId
        assert(victimId && victimId !== thiefId, 'Another player holds the turned card')
        const stolenCardId = this.turnedCard
        this.player(thiefId).exchangeWith(this.player(victimId), givenCardId, stolenCardId)
        this.turnedCardHolderId = thiefId
        this.finishPower(true)
        return { victimId, stolenCardId }
    }

    // Whether a Thief who holds the turned card can have it stolen: not when they hold the card
    // that would steal it.
    mayGiveUpTurnedCard(thiefId: string): boolean {
        return (
            this.turnedCardHolderId === thiefId &&
            !this.player(thiefId).knownHand().includes(counterpartOf(this.turnedCard))
        )
    }

    giveUpTurnedCard(thiefId: string): {
        thiefId: string
        givenCardId: string
        stolenCardId: string
    } {
        this.assertDeciding(thiefId, Character.Thief)
        assert(this.mayGiveUpTurnedCard(thiefId), 'No other player can steal the turned card')
        const stolenCardId = this.turnedCard
        const givenCardId = counterpartOf(stolenCardId)
        const taker = this.holderOf(givenCardId)
        this.player(thiefId).exchangeWith(taker, stolenCardId, givenCardId)
        this.turnedCardHolderId = taker.playerId
        this.finishPower(true)
        return { thiefId: taker.playerId, givenCardId, stolenCardId }
    }

    private holderOf(cardId: string): HydratedCosmicEidexPlayerState {
        const holder = this.players.find((player) => player.knownHand().includes(cardId))
        assertExists(holder, `A player holds ${cardId}`)
        return holder
    }

    declareHotPotato(playerId: string) {
        this.assertDeciding(playerId, Character.HotPotato)
        this.hotPotato = true
        this.finishPower(true)
    }

    setBustScore(playerId: string, bustScore: number) {
        this.assertDeciding(playerId, Character.SpeedTrap)
        this.bustScore = bustScore
        this.finishPower(true)
    }

    declareJackpot(playerId: string, cardId: JackpotCard) {
        this.assertDeciding(playerId, Character.Jackpot)
        this.jackpot = { cardId, playerId }
        this.finishPower(true)
    }

    wishForCard(playerId: string, cardId: string, random: RandomFunction): { giverId: string } {
        this.assertDeciding(playerId, Character.Wishbone)
        const wisher = this.player(playerId)
        const giver = this.holderOf(cardId)
        assert(giver.playerId !== playerId, 'The Wishbone wishes for a card from another hand')
        wisher.exchangeWith(giver, drawFrom(wisher.knownHand(), random), cardId)
        // The card drawn may have been the turned card, which only the two of them know.
        delete this.turnedCardHolderId
        this.finishPower(true)
        return { giverId: giver.playerId }
    }

    private unburied(): string[] {
        return this.players.filter((player) => !player.hasBuried()).map((player) => player.playerId)
    }

    // The Seer buries last, having seen what the others buried.
    playersToBury(): string[] {
        const unburied = this.unburied()
        const seerId = this.ownerOf(Character.Seer)
        const others = unburied.filter((id) => id !== seerId)
        return others.length > 0 ? others : unburied
    }

    private seerIsToLook(): boolean {
        const [last, ...others] = this.unburied()
        return (
            others.length === 0 &&
            last === this.ownerOf(Character.Seer) &&
            this.power === undefined &&
            !this.seerLooked
        )
    }

    // A Hot Potato and the card that wins the jackpot have to be played, and so has the King of
    // Stars in a game with the Guggitaler.
    private mayBeBuried(cardId: string): boolean {
        return (
            !(this.hotPotato && cardId === HotPotatoCard) &&
            cardId !== this.jackpot?.cardId &&
            !(cardId === KingOfStars && this.plays(Character.Guggitaler))
        )
    }

    buryableCards(playerId: string): string[] {
        return this.player(playerId)
            .freeCards()
            .filter((cardId) => this.mayBeBuried(cardId))
    }

    buryCard(playerId: string, cardId: string) {
        assert(this.playersToBury().includes(playerId), `${playerId} does not bury now`)
        assert(!this.mustChooseLead(playerId), `${playerId} first settles the lead`)
        assert(this.buryableCards(playerId).includes(cardId), `${playerId} cannot bury ${cardId}`)
        this.player(playerId).bury(cardId)
        this.startPlayOnceBuried()
    }

    // The first trick opens once everyone has buried a card, and the powers that follow are offered.
    private startPlayOnceBuried() {
        if (this.unburied().length === 0) {
            this.trick = { leaderId: this.forehandId(), plays: [] }
            this.openPowers(PowerWindow.Buried)
        }
    }

    // The Seer sees the lead of the first trick, unless it is their own.
    private leadIsShown(): boolean {
        const seerId = this.ownerOf(Character.Seer)
        return seerId !== undefined && seerId !== this.forehandId()
    }

    private laserDrawsLead(): boolean {
        return this.laserFired === true && this.ownerOf(Character.Laser) !== this.forehandId()
    }

    // The first card is no longer its player's to choose.
    leadIsSettled(): boolean {
        return this.leadIsShown() || this.laserDrawsLead()
    }

    mustChooseLead(playerId: string): boolean {
        const player = this.player(playerId)
        return (
            this.leadIsShown() &&
            playerId === this.forehandId() &&
            !player.hasBuried() &&
            player.chosenLead === undefined
        )
    }

    // A lead that has to be played may not be buried, so one card must be left that can be.
    leadableCards(playerId: string): string[] {
        const hand = this.player(playerId).knownHand()
        return hand.filter((lead) => hand.some((card) => card !== lead && this.mayBeBuried(card)))
    }

    chooseLead(playerId: string, cardId: string) {
        assert(this.mustChooseLead(playerId), `${playerId} has no lead to settle`)
        assert(this.leadableCards(playerId).includes(cardId), `${playerId} cannot lead ${cardId}`)
        this.player(playerId).chosenLead = cardId
    }

    // The Laser does not bury for the Seer. A card that may not be buried is refused, and another
    // drawn.
    fireLaser(
        laserId: string,
        random: RandomFunction
    ): { buriedFor: string[]; refusedBy: string[] } {
        this.assertDeciding(laserId, Character.Laser)
        const seerId = this.ownerOf(Character.Seer)
        const buriedFor = this.others(laserId).filter((id) => id !== seerId)
        const refusedBy: string[] = []
        for (const playerId of buriedFor) {
            const player = this.player(playerId)
            const cardIds = player.knownHand().slice()
            shuffle(cardIds, random)
            const drawn = cardIds.findIndex((cardId) => this.mayBeBuried(cardId))
            const cardId = cardIds[drawn]
            assertExists(cardId, `${playerId} holds a card that may be buried`)
            refusedBy.push(...cardIds.slice(0, drawn).map(() => playerId))
            player.bury(cardId)
        }
        this.laserFired = true
        if (this.leadIsShown() && this.laserDrawsLead()) {
            const leader = this.player(this.forehandId())
            leader.chosenLead = drawFrom(leader.knownHand(), random)
        }
        this.finishPower(true)
        return { buriedFor, refusedBy }
    }

    // A Laser that has fired keeps its own buried card from the Seer.
    lookAtBuriedCards() {
        const seerId = this.ownerOf(Character.Seer)
        assert(seerId !== undefined && this.seerIsToLook(), 'The Seer has nothing to look at yet')
        const laserId = this.laserFired ? this.ownerOf(Character.Laser) : undefined
        this.player(seerId).seen = this.others(seerId).map((playerId): SeenCards => {
            const player = this.player(playerId)
            return {
                playerId,
                ...(playerId === laserId ? {} : { buried: player.knownBuriedCard() }),
                ...(player.chosenLead === undefined ? {} : { lead: player.chosenLead })
            }
        })
        this.seerLooked = true
    }

    robGrave(robberId: string, victimId: string, cardId: string) {
        this.assertDeciding(robberId, Character.GraveRobber)
        assert(this.others(robberId).includes(victimId), 'The Grave Robber robs another player')
        assert(this.buryableCards(robberId).includes(cardId), `${robberId} cannot bury ${cardId}`)
        this.player(robberId).robGraveOf(this.player(victimId), cardId)
        for (const player of this.players) {
            const { seen } = player
            if (seen) {
                player.seen = seen.map((cards) =>
                    cards.playerId === victimId ? { ...cards, robbed: true } : cards
                )
            }
        }
        this.finishPower(true)
    }

    giveCard(playerId: string, cardId: string) {
        const turn = this.assertDeciding(playerId, Character.TeaParty)
        assert(!turn.receivedGifts, 'The Tea Party has her cards')
        const player = this.player(playerId)
        assert(player.freeCards().includes(cardId), `${playerId} cannot give ${cardId}`)
        player.removeFromHand(cardId)
        player.gift = cardId
        this.power = { ...turn, givenBy: [...(turn.givenBy ?? []), playerId] }
    }

    receiveCards() {
        const { character, turn } = this.currentPower()
        const hostId = this.ownerOf(character)
        assert(
            character === Character.TeaParty && hostId !== undefined && !turn.receivedGifts,
            'Nobody gives the Tea Party cards now'
        )
        const host = this.player(hostId)
        host.received = this.others(hostId).map((fromId) => {
            const { gift } = this.player(fromId)
            assertExists(gift, `${fromId} has given a card`)
            return { fromId, cardId: gift }
        })
        host.takeIntoHand(host.received.map(({ cardId }) => cardId))
        const { givenBy: _, ...open } = turn
        this.power = { ...open, receivedGifts: true }
    }

    returnCards(hostId: string, gifts: readonly { toId: string; cardId: string }[]) {
        const turn = this.assertDeciding(hostId, Character.TeaParty)
        assert(turn.receivedGifts, 'The Tea Party gives cards once she has received hers')
        const others = this.others(hostId)
        assert(
            gifts.length === others.length &&
                others.every((id) => gifts.some((gift) => gift.toId === id)),
            'The Tea Party gives each of the others one card'
        )
        const host = this.player(hostId)
        for (const { toId, cardId } of gifts) {
            assert(host.freeCards().includes(cardId), `${hostId} cannot give ${cardId}`)
            const player = this.player(toId)
            const { gift } = player
            assertExists(gift, `${toId} gave a card`)
            host.removeFromHand(cardId)
            player.takeIntoHand([cardId])
            host.noteExchange(player, { gave: cardId, got: gift })
            delete player.gift
        }
        delete host.received
        this.finishPower(true)
    }

    announceScore(playerId: string, score: number) {
        this.assertDeciding(playerId, Character.Predictor)
        this.prediction = score
        this.finishPower(true)
    }

    revalueCard(playerId: string, revalued: RevaluedCard) {
        this.assertDeciding(playerId, Character.Revaluator)
        const player = this.player(playerId)
        assert(
            ![...player.knownHand(), player.knownBuriedCard()].includes(revalued.cardId),
            'The Revaluator may not revalue a card of their own'
        )
        this.revalued = revalued
        this.finishPower(true)
    }

    declareGuggitaler(playerId: string) {
        this.assertDeciding(playerId, Character.Guggitaler)
        this.guggitaler = true
        this.finishPower(true)
    }

    // The Compass decides the direction before the first trick, and later may only reverse it.
    setDirection(playerId: string, direction: PlayDirection) {
        const { window } = this.assertDeciding(playerId, Character.Compass)
        if (window === PowerWindow.BetweenTricks) {
            assert(direction !== this.playDirection(), 'The play already goes that way')
            this.reversals = (this.reversals ?? 0) + 1
        }
        this.direction = direction
        this.finishPower(true)
    }

    playDirection(): PlayDirection {
        return this.direction ?? PlayDirection.Clockwise
    }

    devalueSuit(playerId: string, suit: DevaluedSuit) {
        this.assertDeciding(playerId, Character.BlackFriday)
        this.devalued = suit
        this.finishPower(true)
    }

    // Leads the card shown to the Seer, or one the Laser draws from the hand as it now is.
    leadFirstCard(random: RandomFunction): { playerId: string; cardId: string } {
        assert(
            this.leadIsSettled() && this.isBeforeFirstCard(),
            'The lead is its player’s to choose'
        )
        const playerId = this.forehandId()
        const player = this.player(playerId)
        const cardId = player.chosenLead ?? drawFrom(player.knownHand(), random)
        delete player.chosenLead
        this.playCard(playerId, cardId)
        return { playerId, cardId }
    }

    currentTrick(): Trick {
        assertExists(this.trick, 'No trick is in play')
        return this.trick
    }

    nextToPlay(): string {
        const trick = this.currentTrick()
        const last = trick.plays.at(-1)
        if (last === undefined) {
            return trick.leaderId
        }
        const order = this.turnManager.turnOrder
        return this.playDirection() === PlayDirection.Clockwise
            ? this.turnManager.nextPlayer(last.playerId)
            : (order.at(order.indexOf(last.playerId) - 1) ?? trick.leaderId)
    }

    beginTurn() {
        const playerId = this.nextToPlay()
        this.turnManager.startTurn(playerId, this.actionCount)
        this.activePlayerIds = [playerId]
    }

    finishTurn() {
        this.turnManager.endTurn(this.actionCount)
        this.activePlayerIds = []
    }

    legalPlays(playerId: string): string[] {
        if (playerId !== this.nextToPlay()) {
            return []
        }
        return legalPlays(
            this.player(playerId).knownHand(),
            this.currentTrick().plays,
            this.mode(),
            this.revalued
        )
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
        const winnerId = trickWinner(trick.plays, this.mode(), this.revalued)
        this.tricks.push({
            plays: trick.plays,
            winnerId,
            ...(this.goesToJackpot(trick.plays) ? { toJackpot: true } : {})
        })
        if (this.jackpot && trick.plays.some((play) => play.cardId === this.jackpot?.cardId)) {
            this.jackpot = { ...this.jackpot, winnerId }
        }
        delete this.traded
        if (this.isHandOver()) {
            delete this.trick
        } else {
            this.trick = { leaderId: winnerId, plays: [] }
            this.openPowers(PowerWindow.BetweenTricks)
        }
        return { trickWinnerId: winnerId }
    }

    // A trick of nothing but Ravens and Lizards does, until the jackpot has been won.
    private goesToJackpot(plays: readonly TrickPlay[]): boolean {
        return (
            this.jackpot !== undefined &&
            this.jackpot.winnerId === undefined &&
            plays.every(({ cardId }) => [Suit.Ravens, Suit.Lizards].includes(suitOf(cardId)))
        )
    }

    // Who has the cards of a trick; nobody while they lie in the jackpot.
    takerOf(trick: CompletedTrick): string | undefined {
        return trick.toJackpot ? this.jackpot?.winnerId : trick.winnerId
    }

    isHandOver(): boolean {
        return this.tricks.length > 0 && (this.handsAreEmpty() || this.isLostToHotPotato())
    }

    // A player who has taken the Hot Potato and can no longer win every trick has lost the hand, and
    // the other two score whatever comes, unless the Predictor may yet hit their score.
    private isLostToHotPotato(): boolean {
        const winners = new Set(this.tricks.map((trick) => trick.winnerId))
        return (
            this.hotPotatoTakerId() !== undefined &&
            winners.size > 1 &&
            this.prediction === undefined
        )
    }

    private handsAreEmpty(): boolean {
        return this.players.every((player) => player.handCount === 0)
    }

    tricksWonBy(playerId: string): CompletedTrick[] {
        return this.tricks.filter((trick) => trick.winnerId === playerId)
    }

    // Scores the hand and passes the deal to the left, unless the hand is to be played again.
    endHand(): HandResult {
        assert(this.isHandOver(), 'The hand is not over')
        const { dealerId, turnedCard, bustScore, guggitaler, devalued } = this
        const endedEarly = !this.handsAreEmpty()
        const values: CardValues = { mode: this.mode(), devalued }
        const jackpot = this.jackpotResult({ ...values, guggitaler })
        const jackpotCards = this.jackpotCards()
        const hotPotatoTakerId = this.hotPotatoTakerId()
        const lastWinnerId = this.tricks.at(-1)?.winnerId
        const piles = this.seats().map((playerId) => {
            const tricks = this.tricksWonBy(playerId)
            const won = cardsOf(tricks.filter((trick) => !trick.toJackpot))
            const buried = this.player(playerId).knownBuriedCard()
            const lastTrick = !endedEarly && playerId === lastWinnerId
            // The jackpot's declarer buried their card in it.
            const own = playerId === jackpot?.playerId ? won : [...won, buried]
            const taken = playerId === jackpot?.winnerId ? [...own, ...jackpotCards] : own
            const scored = pointsOf(taken, values) + (lastTrick ? LastTrickPoints : 0)
            return {
                playerId,
                tricks: tricks.length,
                buried,
                won,
                lastTrick,
                points: guggitaler ? pointsOf(taken, { ...values, guggitaler }) : scored,
                scored
            }
        })
        const prediction = this.predictionResult(piles)
        const predictorId = piles.find(
            ({ playerId, tricks, scored }) =>
                playerId === prediction?.playerId && tricks > 0 && scored === prediction.announced
        )?.playerId
        const { verdict, finishLine, awards } = awardHand(
            piles.map(({ playerId, tricks, points }) => ({
                playerId,
                points,
                wonEveryTrick: tricks === this.tricks.length,
                victoryPoints: this.player(playerId).victoryPoints
            })),
            {
                bustScore: guggitaler ? GuggitalerPoints : bustScore,
                hotPotatoTakerId,
                predictorId
            }
        )
        const players = piles.map(({ scored: _, ...pile }) => {
            const player = this.player(pile.playerId)
            const before = player.victoryPoints
            const award = awards.find(({ playerId }) => playerId === pile.playerId)
            assertExists(award, `${pile.playerId} is scored`)
            player.victoryPoints += award.change
            return { ...pile, before, after: player.victoryPoints }
        })
        if (finishLine !== FinishLine.PlayAgain) {
            this.dealerId = this.forehandId()
        }
        this.roundManager.endRound(this.actionCount)
        return {
            dealerId,
            turnedCard,
            players,
            verdict,
            ...(bustScore === undefined ? {} : { bustScore }),
            ...(hotPotatoTakerId === undefined ? {} : { hotPotatoTakerId }),
            ...(jackpot === undefined ? {} : { jackpot }),
            ...(prediction === undefined ? {} : { prediction }),
            ...(guggitaler ? { guggitaler } : {}),
            ...(devalued === undefined ? {} : { devalued }),
            ...(endedEarly ? { endedEarly } : {}),
            ...(finishLine === undefined ? {} : { finishLine })
        }
    }

    private predictionResult(
        piles: readonly { playerId: string; scored: number }[]
    ): PredictionResult | undefined {
        const pile = piles.find(({ playerId }) => playerId === this.ownerOf(Character.Predictor))
        return this.prediction === undefined || pile === undefined
            ? undefined
            : { playerId: pile.playerId, announced: this.prediction, scored: pile.scored }
    }

    // A Guggitaler hand knows no Hot Potato.
    private hotPotatoTakerId(): string | undefined {
        if (!this.hotPotato || this.guggitaler) {
            return undefined
        }
        const trick = this.tricks.find(({ plays }) =>
            plays.some((play) => play.cardId === HotPotatoCard)
        )
        return trick ? this.takerOf(trick) : undefined
    }

    // The cards of the tricks that went to the jackpot, with its declarer's buried card.
    private jackpotCards(): string[] {
        return this.jackpot === undefined
            ? []
            : [
                  ...cardsOf(this.tricks.filter((trick) => trick.toJackpot)),
                  this.player(this.jackpot.playerId).knownBuriedCard()
              ]
    }

    private jackpotResult(values: CardValues): JackpotResult | undefined {
        if (!this.jackpot) {
            return undefined
        }
        return {
            ...this.jackpot,
            cards: cardsOf(this.tricks.filter((trick) => trick.toJackpot)),
            points: pointsOf(this.jackpotCards(), values)
        }
    }

    winnerId(): string | undefined {
        return this.players.find((player) => player.victoryPoints >= WinningPoints)?.playerId
    }
}

function drawFrom(cardIds: readonly string[], random: RandomFunction): string {
    const drawn = cardIds[Math.floor(random() * cardIds.length)]
    assertExists(drawn, 'There is a card to draw')
    return drawn
}

function cardsOf(tricks: readonly CompletedTrick[]): string[] {
    return tricks.flatMap((trick) => trick.plays.map((play) => play.cardId))
}
