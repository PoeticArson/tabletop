import { assertExists, type GameAction } from '@tabletop/common'
import {
    AcceptTrade,
    ActionType,
    AnnounceScore,
    BuryCard,
    buryingGroup,
    BustScore,
    ChangeTrumps,
    Character,
    ChooseLead,
    CosmicEidexPreferenceDefinition,
    DeclareGuggitaler,
    DeclareHotPotato,
    DeclareJackpot,
    DevalueSuit,
    FireLaser,
    GiveCard,
    GiveUpTurnedCard,
    isEndHand,
    MachineState,
    OfferTrade,
    PassPower,
    PickUpCard,
    PlayCard,
    PowerWindow,
    RefuseTrade,
    ReturnCards,
    RevalueCard,
    RobGrave,
    SetBustScore,
    SetDirection,
    StealTurnedCard,
    teaGroup,
    WishForCard,
    type CardExchange,
    type CosmicEidexPreferences,
    type CosmicEidexProjectedState,
    type DevaluedSuit,
    type HandResult,
    type HydratedCosmicEidexGameState,
    type JackpotCard,
    type PlayDirection,
    type PlayMode,
    type SeenCards
} from '@tabletop/cosmic-eidex'
import {
    GameSession,
    undoableStagedSelection,
    type AnimationContext,
    type PresentedTransition,
    type TitlePreferences
} from '@tabletop/frontend-components'
import { BuryAnimator } from '$lib/animators/buryAnimator.js'
import { CardPlaces } from '$lib/animators/cardPlaces.js'
import { DealAnimator } from '$lib/animators/dealAnimator.js'
import { ExchangeAnimator } from '$lib/animators/exchangeAnimator.js'
import { CardFlights, type FlyingCard } from '$lib/animators/flights.js'
import { TrickAnimator } from '$lib/animators/trickAnimator.js'
import { sortHand } from '$lib/utils/handOrder.js'
import { shownTrickOf, type ShownTrick } from '$lib/utils/trickMotion.js'
import { wonCardCount } from '$lib/utils/wonCards.js'
import {
    CardStageOrder,
    draftedNumberOf,
    draftNumber,
    pickCard,
    pickedCardOf,
    pickOneOfTwo,
    secondCardOf,
    type CardSelection,
    type CardSelectionValues
} from './stagedSelection.js'

type SessionOptions = ConstructorParameters<
    typeof GameSession<CosmicEidexProjectedState, HydratedCosmicEidexGameState>
>[0]

// Where the Predictor's slider starts: about a third of a hand's points.
const FirstPrediction = 52

export class CosmicEidexGameSession extends GameSession<
    CosmicEidexProjectedState,
    HydratedCosmicEidexGameState
> {
    readonly preferences: TitlePreferences<typeof CosmicEidexPreferences> = this.createPreferences(
        CosmicEidexPreferenceDefinition
    )

    readonly handHighToLow: boolean = $derived(this.preferences.values.handHighToLow)
    readonly keepTricks: boolean = $derived(this.preferences.values.keepTricks)
    readonly playsOnClick: boolean = $derived(this.preferences.values.playOnClick)
    readonly liftsOnHover: boolean = $derived(this.preferences.values.liftOnHover)

    private readonly canAct = $derived(this.isPlayable && !this.isViewingHistory && this.isMyTurn)

    private cardSelection: CardSelection = $state({})

    // Undo takes back a picked card before it undoes an action.
    constructor(options: SessionOptions) {
        super(options)
        this.localSelections.register(
            undoableStagedSelection<CardSelectionValues>(
                CardStageOrder,
                () => this.cardSelection,
                (selection) => (this.cardSelection = selection)
            )
        )
    }

    readonly machineState = $derived(this.gameState.machineState)
    readonly isBurying: boolean = $derived(this.machineState === MachineState.Burying)

    // The cards are dealt and nobody has played yet: the turned card is still looked at.
    readonly isOpening: boolean = $derived(
        this.isBurying ||
            this.gameState.power?.window === PowerWindow.Dealt ||
            this.gameState.power?.window === PowerWindow.Burying
    )
    readonly playMode: PlayMode = $derived(this.gameState.mode())

    readonly myHand: string[] = $derived(
        sortHand(this.myPlayerState?.hand ?? [], this.playMode, this.handHighToLow)
    )

    readonly myBuriedCard: string | undefined = $derived(this.myPlayerState?.buried?.[0])

    // Seats from mine round the table in turn order; the board draws them clockwise from my seat.
    readonly seatsFromMe: string[] = $derived.by(() => {
        const order = this.gameState.turnManager.turnOrder
        const start = Math.max(order.indexOf(this.myPlayer?.id ?? ''), 0)
        return [...order.slice(start), ...order.slice(0, start)]
    })

    readonly buriesCard: boolean = $derived(this.canTake(ActionType.BuryCard))

    // The trade the Trader offers me, or else the character whose power I decide on.
    readonly answersTrade: boolean = $derived(this.canTake(ActionType.AcceptTrade))
    readonly decidesOnPower: boolean = $derived(
        this.canAct && this.machineState === MachineState.UsingPowers
    )
    readonly offeredPower: Character | undefined = $derived(
        this.decidesOnPower && !this.answersTrade
            ? this.gameState.currentPower().character
            : undefined
    )

    readonly choosesLead: boolean = $derived(this.canTake(ActionType.ChooseLead))
    readonly givesToTeaParty: boolean = $derived(this.canTake(ActionType.GiveCard))
    readonly robsGrave: boolean = $derived(this.canTake(ActionType.RobGrave))
    readonly returnsCards: boolean = $derived(this.canTake(ActionType.ReturnCards))

    // The cards I may bury, play or give now.
    readonly choosableCards: string[] = $derived.by(() => {
        const allowed = this.allowedCards()
        return this.myHand.filter((cardId) => allowed.includes(cardId))
    })

    private allowedCards(): string[] {
        if (this.buriesCard || this.robsGrave) {
            return this.gameState.buryableCards(this.myPlayerId())
        }
        if (this.choosesLead) {
            return this.gameState.leadableCards(this.myPlayerId())
        }
        if (this.givesToTeaParty || this.returnsCards) {
            return this.gameState.player(this.myPlayerId()).freeCards()
        }
        if (this.canTake(ActionType.StealTurnedCard)) {
            return this.myHand
        }
        return this.canTake(ActionType.PlayCard) ? this.gameState.legalPlays(this.myPlayerId()) : []
    }

    // A second click on a card, or a drag onto the table, carries out the choice. A card for a
    // grave or for one of two players also needs a button.
    readonly cardConfirms: boolean = $derived(!this.robsGrave && !this.returnsCards)

    readonly pickedCard: string | undefined = $derived.by(() => {
        const picked = pickedCardOf(this.cardSelection)
        return picked !== undefined && this.choosableCards.includes(picked) ? picked : undefined
    })

    // Every card picked, in the order picked: the Tea Party picks one for each of the others.
    readonly pickedCards: string[] = $derived(
        [this.pickedCard, this.returnsCards ? secondCardOf(this.cardSelection) : undefined].flatMap(
            (cardId) => (cardId !== undefined && this.choosableCards.includes(cardId) ? cardId : [])
        )
    )

    // The others, from my left round the table.
    readonly others: string[] = $derived(this.seatsFromMe.slice(1))

    readonly myCards: string[] = $derived([...this.myHand, ...(this.myPlayerState?.buried ?? [])])

    // I name a card from the whole pack, but not one of my own.
    readonly choosesFromPack: boolean = $derived(
        this.offeredPower === Character.Wishbone || this.offeredPower === Character.Revaluator
    )

    readonly namedCard: string | undefined = $derived.by(() => {
        const picked = pickedCardOf(this.cardSelection)
        return this.choosesFromPack && picked !== undefined && !this.myCards.includes(picked)
            ? picked
            : undefined
    })

    readonly numberDraft: number = $derived(
        draftedNumberOf(this.cardSelection) ??
            (this.offeredPower === Character.Predictor ? FirstPrediction : BustScore)
    )

    // What I gave and got in this hand's exchanges.
    readonly myExchanges: readonly CardExchange[] = $derived(this.myPlayerState?.exchanges ?? [])

    // What I saw as the Seer.
    readonly seen: readonly SeenCards[] = $derived(this.myPlayerState?.seen ?? [])

    // The trick on the table. Each animated transition sets it to the trick it shows (a won trick
    // while it is shown and taken), so arriving cards are drawn before the state swap.
    shownTrick: ShownTrick = $derived(shownTrickOf(this.gameState, this.keepTricks))

    readonly cardPlaces = new CardPlaces()

    // Cards crossing the table, drawn only while they fly.
    flyingCards: FlyingCard[] = $state([])

    readonly cardFlights = new CardFlights(this.cardPlaces, {
        show: (cards) => {
            this.flyingCards = [...this.flyingCards, ...cards]
        },
        clear: () => {
            this.flyingCards = []
        },
        isViewer: (playerId) => this.myPlayer?.id === playerId
    })

    readonly trickAnimator = new TrickAnimator(this.cardPlaces, this.cardFlights, {
        present: (trick) => {
            this.shownTrick = trick
        },
        keepsTricks: () => this.keepTricks
    })

    readonly dealAnimator = new DealAnimator(this.cardPlaces, this.cardFlights)
    readonly buryAnimator = new BuryAnimator(this.cardPlaces, this.cardFlights)

    readonly exchangeAnimator = new ExchangeAnimator(this.cardPlaces, this.cardFlights)

    readonly handsFinished: number = $derived(
        this.gameState.roundManager.series.filter((round) => round.end !== undefined).length
    )

    readonly lastHandResult: HandResult | undefined = $derived(
        this.actions.findLast(isEndHand)?.metadata
    )

    // The last hand's summary shows while the next is buried, until its first card, and once the
    // game is over.
    readonly showsHandSummary: boolean = $derived(
        this.lastHandResult !== undefined &&
            (this.machineState === MachineState.EndOfGame ||
                (this.gameState.tricks.length === 0 && !this.gameState.trick?.plays.length))
    )

    readonly name = (playerId: string): string => this.getPlayerName(playerId)

    canTake(type: ActionType): boolean {
        return this.canAct && this.validActionTypes.includes(type)
    }

    myPlayerId(): string {
        assertExists(this.myPlayer, 'Only a seated player acts')
        return this.myPlayer.id
    }

    // The cards in a player's pile, or in the jackpot.
    wonCardsOf(pileId: string): number {
        return wonCardCount(this.gameState, pileId, this.keepTricks)
    }

    setHandHighToLow(highToLow: boolean) {
        this.preferences.set({ handHighToLow: highToLow })
    }

    setKeepTricks(keep: boolean) {
        this.preferences.set({ keepTricks: keep })
    }

    setPlayOnClick(oneClick: boolean) {
        this.preferences.set({ playOnClick: oneClick })
    }

    setLiftOnHover(lift: boolean) {
        this.preferences.set({ liftOnHover: lift })
    }

    override async onGameStateChange(change: {
        to: HydratedCosmicEidexGameState
        from?: HydratedCosmicEidexGameState
        action?: GameAction
        animationContext: AnimationContext
    }) {
        await Promise.all([
            this.trickAnimator.onGameStateChange(change),
            this.dealAnimator.onGameStateChange(change),
            this.buryAnimator.onGameStateChange(change),
            this.exchangeAnimator.onGameStateChange(change)
        ])
    }

    // The first click picks a card and a second on the same card confirms it, unless one click
    // does both.
    async pickOrConfirm(cardId: string) {
        if (!this.choosableCards.includes(cardId)) {
            return
        }
        if (this.returnsCards) {
            this.handMayShift = true
            this.cardSelection = pickOneOfTwo(this.cardSelection, cardId)
            return
        }
        if (this.cardConfirms && (this.playsOnClick || this.pickedCard === cardId)) {
            await this.confirmCard(cardId)
            return
        }
        this.handMayShift = true
        this.cardSelection = pickCard(cardId)
    }

    async confirmCard(cardId: string) {
        if (this.buriesCard) {
            await this.buryCard(cardId)
        } else if (this.choosesLead) {
            await this.applyAction(
                this.createPlayerAction(ChooseLead, {
                    cardId,
                    simultaneousGroupId: buryingGroup(this.gameState)
                })
            )
        } else if (this.givesToTeaParty) {
            await this.applyAction(
                this.createPlayerAction(GiveCard, {
                    cardId,
                    simultaneousGroupId: teaGroup(this.gameState)
                })
            )
        } else if (this.canTake(ActionType.StealTurnedCard)) {
            await this.applyAction(
                this.createPlayerAction(StealTurnedCard, { revealsInfo: true, givenCardId: cardId })
            )
        } else {
            await this.playCard(cardId)
        }
    }

    async passPower(restOfHand = false) {
        await this.applyAction(
            this.createPlayerAction(PassPower, {
                ...(restOfHand ? { restOfHand: true } : {}),
                ...(this.offeredPower === Character.Trumphator ? { revealsInfo: true } : {})
            })
        )
    }

    async offerTrade(toId: string) {
        await this.applyAction(this.createPlayerAction(OfferTrade, { toId }))
    }

    async acceptTrade() {
        await this.applyAction(this.createPlayerAction(AcceptTrade, { revealsInfo: true }))
    }

    async refuseTrade() {
        await this.applyAction(this.createPlayerAction(RefuseTrade))
    }

    async changeTrumps() {
        await this.applyAction(this.createPlayerAction(ChangeTrumps, { revealsInfo: true }))
    }

    async pickUpCard() {
        await this.applyAction(this.createPlayerAction(PickUpCard, { revealsInfo: true }))
    }

    async giveUpTurnedCard() {
        await this.applyAction(this.createPlayerAction(GiveUpTurnedCard, { revealsInfo: true }))
    }

    async declareHotPotato() {
        await this.applyAction(this.createPlayerAction(DeclareHotPotato))
    }

    draftNumber(value: number) {
        this.cardSelection = draftNumber(value)
    }

    async setBustScore() {
        await this.applyAction(
            this.createPlayerAction(SetBustScore, { bustScore: this.numberDraft })
        )
    }

    async declareJackpot(cardId: JackpotCard) {
        await this.applyAction(this.createPlayerAction(DeclareJackpot, { cardId }))
    }

    pickFromPack(cardId: string) {
        this.cardSelection = pickCard(cardId)
    }

    async makeWish() {
        if (this.namedCard !== undefined) {
            await this.applyAction(
                this.createPlayerAction(WishForCard, { revealsInfo: true, cardId: this.namedCard })
            )
        }
    }

    async fireLaser() {
        await this.applyAction(this.createPlayerAction(FireLaser, { revealsInfo: true }))
    }

    async robGrave(victimId: string) {
        if (this.pickedCard !== undefined) {
            await this.applyAction(
                this.createPlayerAction(RobGrave, {
                    revealsInfo: true,
                    victimId,
                    cardId: this.pickedCard
                })
            )
        }
    }

    async returnCards() {
        const gifts = this.others.flatMap((toId, index) => {
            const cardId = this.pickedCards[index]
            return cardId === undefined ? [] : [{ toId, cardId }]
        })
        if (gifts.length === this.others.length) {
            await this.applyAction(
                this.createPlayerAction(ReturnCards, { revealsInfo: true, gifts })
            )
        }
    }

    async announceScore() {
        await this.applyAction(this.createPlayerAction(AnnounceScore, { score: this.numberDraft }))
    }

    async revalueCard(highest: boolean) {
        if (this.namedCard !== undefined) {
            await this.applyAction(
                this.createPlayerAction(RevalueCard, { cardId: this.namedCard, highest })
            )
        }
    }

    async declareGuggitaler() {
        await this.applyAction(this.createPlayerAction(DeclareGuggitaler))
    }

    async setDirection(direction: PlayDirection) {
        await this.applyAction(this.createPlayerAction(SetDirection, { direction }))
    }

    async devalueSuit(suit: DevaluedSuit) {
        await this.applyAction(this.createPlayerAction(DevalueSuit, { suit }))
    }

    // Whether the hand may slide as a card opens for a look, after the player picks or focuses
    // one. Every new state stops it, so the hand lays out a dealt or played card at once and its
    // cards move only with the animators.
    handMayShift = $state(false)

    override beforeNewState(transition: PresentedTransition) {
        super.beforeNewState(transition)
        this.handMayShift = false
    }

    private async buryCard(cardId: string) {
        await this.applyAction(
            this.createPlayerAction(BuryCard, {
                cardId,
                simultaneousGroupId: buryingGroup(this.gameState)
            })
        )
    }

    private async playCard(cardId: string) {
        await this.applyAction(this.createPlayerAction(PlayCard, { cardId }))
    }
}
