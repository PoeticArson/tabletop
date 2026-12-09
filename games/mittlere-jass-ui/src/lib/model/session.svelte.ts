import {
    GameSession,
    undoableStagedSelection,
    type AnimationContext,
    type PresentedTransition,
    type TitlePreferences
} from '@tabletop/frontend-components'
import { assertExists, type GameAction } from '@tabletop/common'
import {
    ActionType,
    isEndHand,
    MachineState,
    MittlereJassPreferenceDefinition,
    PlayCard,
    type HandResult,
    type HydratedMittlereJassGameState,
    type MittlereJassPreferences,
    type MittlereJassProjectedState
} from '@tabletop/mittlere-jass'
import { CardPlaces } from '$lib/animators/cardPlaces.js'
import { DealAnimator } from '$lib/animators/dealAnimator.js'
import { CardFlights, type FlyingCard } from '$lib/animators/flights.js'
import { TrickAnimator } from '$lib/animators/trickAnimator.js'
import { shownTrickOf, type ShownTrick } from '$lib/utils/trickMotion.js'
import { scoreSheet, type ScoreSheet } from '$lib/utils/scoreSheet.js'
import { sortHand } from '$lib/utils/handOrder.js'
import { wonCardCount } from '$lib/utils/wonCards.js'
import { cardNames, type CardNames, type CardStyle } from '$lib/utils/cardFaces.js'
import type { Names } from '$lib/utils/actionDescription.js'
import {
    pickedToPlay,
    pickToPlay,
    PlayStageOrder,
    type PlaySelection,
    type PlaySelectionValues
} from './stagedSelection.js'

type SessionOptions = ConstructorParameters<
    typeof GameSession<MittlereJassProjectedState, HydratedMittlereJassGameState>
>[0]

export class MittlereJassGameSession extends GameSession<
    MittlereJassProjectedState,
    HydratedMittlereJassGameState
> {
    readonly preferences: TitlePreferences<typeof MittlereJassPreferences> = this.createPreferences(
        MittlereJassPreferenceDefinition
    )

    readonly handHighToLow: boolean = $derived(this.preferences.values.handHighToLow)
    // "Don't clear tricks": a won trick stays on the table until the next lead.
    readonly keepTricks: boolean = $derived(this.preferences.values.keepTricks)
    // Swiss or French suits and indices, on the cards and in every text that names a card or suit.
    readonly cardStyle: CardStyle = $derived(this.preferences.values.cardStyle)
    readonly cardNames: CardNames = $derived(cardNames(this.cardStyle))
    readonly names: Names = $derived({
        name: (playerId: string) => this.getPlayerName(playerId),
        cards: this.cardNames
    })

    private readonly canAct = $derived(this.isPlayable && !this.isViewingHistory && this.isMyTurn)

    private playSelection: PlaySelection = $state({})

    // Undo takes back a picked card before it undoes an action.
    constructor(options: SessionOptions) {
        super(options)
        this.localSelections.register(
            undoableStagedSelection<PlaySelectionValues>(
                PlayStageOrder,
                () => this.playSelection,
                (selection) => (this.playSelection = selection)
            )
        )
    }

    readonly machineState = $derived(this.gameState.machineState)

    readonly myHand: string[] = $derived(
        sortHand(this.myPlayerState?.hand ?? [], this.gameState.trump, this.handHighToLow)
    )

    // Seats from mine round the table in turn order; the board draws them clockwise from my seat.
    readonly seatsFromMe: string[] = $derived.by(() => {
        const order = this.gameState.turnManager.turnOrder
        const start = Math.max(order.indexOf(this.myPlayer?.id ?? ''), 0)
        return [...order.slice(start), ...order.slice(0, start)]
    })

    readonly playableCards: string[] = $derived(
        this.canTake(ActionType.PlayCard) ? this.gameState.legalPlays(this.myPlayerId()) : []
    )

    readonly pickedCard: string | undefined = $derived.by(() => {
        const picked = pickedToPlay(this.playSelection)
        return picked !== undefined && this.playableCards.includes(picked) ? picked : undefined
    })

    // The trick on the table. Each animated transition sets it to the trick it shows (a won trick
    // while it is shown and taken), so arriving cards are drawn before the state swap.
    shownTrick: ShownTrick = $derived(shownTrickOf(this.gameState, this.keepTricks))

    readonly cardPlaces = new CardPlaces()

    // Cards crossing the table in a deal, drawn only while they fly.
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

    readonly lastHandResult: HandResult | undefined = $derived(
        this.actions.findLast(isEndHand)?.metadata
    )

    // Hands finished in the state on screen: every deal so far but the one being played. A called
    // game ends with that hand unfinished.
    readonly handsFinished: number = $derived(
        this.gameState.roundManager.series.filter((round) => round.end !== undefined).length
    )

    readonly scoreSheet: ScoreSheet = $derived(
        scoreSheet(this.actions, this.gameState.players, this.handsFinished)
    )

    // The summary shows before the first card of the next hand, and once the last hand is over.
    readonly showsHandSummary = $derived(
        this.lastHandResult !== undefined &&
            ((this.machineState === MachineState.Playing &&
                this.gameState.tricks.length === 0 &&
                (this.gameState.trick?.plays.length ?? 0) === 0) ||
                this.machineState === MachineState.EndOfGame)
    )

    readonly canUndo = $derived(
        this.isPlayable &&
            !this.isViewingHistory &&
            (this.hasLocalSelection || Boolean(this.undoableAction))
    )

    canTake(type: ActionType): boolean {
        return this.canAct && this.validActionTypes.includes(type)
    }

    myPlayerId(): string {
        assertExists(this.myPlayer, 'Only a seated player acts')
        return this.myPlayer.id
    }

    wonCardsOf(playerId: string): number {
        return wonCardCount(this.gameState, playerId, this.keepTricks)
    }

    setHandHighToLow(highToLow: boolean) {
        this.preferences.set({ handHighToLow: highToLow })
    }

    setKeepTricks(keep: boolean) {
        this.preferences.set({ keepTricks: keep })
    }

    setCardStyle(style: CardStyle) {
        this.preferences.set({ cardStyle: style })
    }

    override async onGameStateChange(change: {
        to: HydratedMittlereJassGameState
        from?: HydratedMittlereJassGameState
        action?: GameAction
        animationContext: AnimationContext
    }) {
        await Promise.all([
            this.trickAnimator.onGameStateChange(change),
            this.dealAnimator.onGameStateChange(change)
        ])
    }

    // The first click picks a card; a second click on the same card plays it.
    async pickOrPlay(cardId: string) {
        if (!this.playableCards.includes(cardId)) {
            return
        }
        if (this.pickedCard === cardId) {
            await this.playCard(cardId)
            return
        }
        this.handMayShift = true
        this.playSelection = pickToPlay(cardId)
    }

    // Whether the hand may slide as a card opens for a look, after the player picks or focuses
    // one. Every new state stops it, so the hand lays out a dealt, taken or played card at once
    // and its cards move only with the animators.
    handMayShift = $state(false)

    override beforeNewState(transition: PresentedTransition) {
        super.beforeNewState(transition)
        this.handMayShift = false
    }

    async playCard(cardId: string) {
        await this.applyAction(this.createPlayerAction(PlayCard, { cardId }))
    }
}
