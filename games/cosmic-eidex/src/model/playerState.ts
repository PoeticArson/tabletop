import { Zone } from '@tabletop/card-games'
import { assert, assertExists, Color, Hydratable, PlayerState, Visibility } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { CardIdSchema } from '../components/cards.js'
import { CharacterSchema, type Character } from '../components/characters.js'

// A card this player gave another for one of theirs. Only the two of them know which cards moved.
// The Grave Robber exchanges a card of the hand for the other's buried one.
export type CardExchange = Type.Static<typeof CardExchange>
export const CardExchange = Type.Object({
    withId: Type.String(),
    gave: CardIdSchema,
    got: CardIdSchema,
    robbed: Type.Optional(Type.Literal(true))
})

export type ReceivedCard = Type.Static<typeof ReceivedCard>
export const ReceivedCard = Type.Object({
    fromId: Type.String(),
    cardId: CardIdSchema
})

// What the Seer saw before burying: a player's buried card, and the lead of the first trick.
export type SeenCards = Type.Static<typeof SeenCards>
export const SeenCards = Type.Object({
    playerId: Type.String(),
    buried: Type.Optional(CardIdSchema),
    lead: Type.Optional(CardIdSchema),
    // The Grave Robber has since taken that buried card.
    robbed: Type.Optional(Type.Literal(true))
})

export type CosmicEidexPlayerState = Type.Static<typeof CosmicEidexPlayerState>
export const CosmicEidexPlayerState = Type.Object({
    ...PlayerState.properties,
    hand: Visibility.protect(Type.Array(CardIdSchema), { policy: Visibility.Policy.Owner }),
    handCount: Type.Integer({ minimum: 0 }),
    // The table sees only that a card is buried; its owner may look at it.
    buried: Visibility.protect(Type.Array(CardIdSchema), { policy: Visibility.Policy.Owner }),
    buriedCount: Type.Integer({ minimum: 0 }),
    victoryPoints: Type.Integer({ minimum: 0 }),
    // The Cosmic Character whose power the player keeps for the whole game, in a game with them.
    character: Type.Optional(CharacterSchema),
    // This hand's exchanges, oldest first.
    exchanges: Type.Optional(
        Visibility.protect(Type.Array(CardExchange), { policy: Visibility.Policy.Owner })
    ),
    // The card that will lead the first trick, already shown to the Seer. It stays in the hand.
    chosenLead: Type.Optional(
        Visibility.protect(CardIdSchema, { policy: Visibility.Policy.Owner })
    ),
    // A card on its way to the Tea Party, until both others have given theirs.
    gift: Type.Optional(Visibility.protect(CardIdSchema, { policy: Visibility.Policy.Owner })),
    // What the Tea Party was given, until she has given each of the others a card.
    received: Type.Optional(
        Visibility.protect(Type.Array(ReceivedCard), { policy: Visibility.Policy.Owner })
    ),
    seen: Type.Optional(
        Visibility.protect(Type.Array(SeenCards), { policy: Visibility.Policy.Owner })
    )
})

export const CosmicEidexProjectedPlayerState =
    Visibility.createProjectionSchema(CosmicEidexPlayerState)
export type CosmicEidexProjectedPlayerState = Type.Static<typeof CosmicEidexProjectedPlayerState>
const CosmicEidexProjectedPlayerStateValidator = Compile(CosmicEidexProjectedPlayerState)

const Hand = new Zone({ cards: 'hand', count: 'handCount' })
const Buried = new Zone({ cards: 'buried', count: 'buriedCount' })

export function newPlayerState(
    playerId: string,
    color: Color,
    character?: Character
): CosmicEidexPlayerState {
    return {
        playerId,
        color,
        hand: [],
        handCount: 0,
        buried: [],
        buriedCount: 0,
        victoryPoints: 0,
        ...(character === undefined ? {} : { character })
    }
}

export class HydratedCosmicEidexPlayerState
    extends Hydratable<typeof CosmicEidexProjectedPlayerState>
    implements CosmicEidexProjectedPlayerState
{
    declare playerId: string
    declare color: Color
    declare hand?: string[]
    declare handCount: number
    declare buried?: string[]
    declare buriedCount: number
    declare victoryPoints: number
    declare character?: Character
    declare exchanges?: CardExchange[]
    declare chosenLead?: string
    declare gift?: string
    declare received?: ReceivedCard[]
    declare seen?: SeenCards[]

    constructor(data: CosmicEidexProjectedPlayerState) {
        super(data, CosmicEidexProjectedPlayerStateValidator)
    }

    knownHand(): string[] {
        return Hand.knownCards(this)
    }

    knownBuriedCard(): string {
        const [cardId] = Buried.knownCards(this)
        assertExists(cardId, `${this.playerId} has buried no card`)
        return cardId
    }

    // The hand but for the lead shown to the Seer, which can no longer go anywhere but the trick.
    freeCards(): string[] {
        return this.knownHand().filter((cardId) => cardId !== this.chosenLead)
    }

    hasBuried(): boolean {
        return this.buriedCount > 0
    }

    beginHand() {
        Hand.clear(this)
        Buried.clear(this)
        delete this.exchanges
        delete this.chosenLead
        delete this.gift
        delete this.received
        delete this.seen
    }

    takeIntoHand(cardIds: readonly string[]) {
        Hand.add(this, cardIds)
    }

    removeFromHand(cardId: string) {
        Hand.remove(this, [cardId])
    }

    // Gives another player a card of this hand for one of theirs.
    exchangeWith(other: HydratedCosmicEidexPlayerState, gave: string, got: string) {
        Hand.remove(this, [gave])
        Hand.remove(other, [got])
        Hand.add(this, [got])
        Hand.add(other, [gave])
        this.noteExchange(other, { gave, got })
    }

    // Buries a card of this hand for another player and takes the one they had buried.
    robGraveOf(other: HydratedCosmicEidexPlayerState, gave: string): string {
        const got = other.knownBuriedCard()
        Hand.remove(this, [gave])
        Buried.replace(other, [gave])
        Hand.add(this, [got])
        this.noteExchange(other, { gave, got, robbed: true })
        return got
    }

    noteExchange(
        other: HydratedCosmicEidexPlayerState,
        { gave, got, robbed }: Pick<CardExchange, 'gave' | 'got' | 'robbed'>
    ) {
        const how = robbed ? { robbed } : {}
        this.exchanges = [...(this.exchanges ?? []), { withId: other.playerId, gave, got, ...how }]
        other.exchanges = [
            ...(other.exchanges ?? []),
            { withId: this.playerId, gave: got, got: gave, ...how }
        ]
    }

    swapHandsWith(other: HydratedCosmicEidexPlayerState) {
        const mine = this.knownHand()
        Hand.replace(this, other.knownHand())
        Hand.replace(other, mine)
    }

    bury(cardId: string) {
        assert(!this.hasBuried(), `${this.playerId} has already buried a card`)
        Hand.remove(this, [cardId])
        Buried.add(this, [cardId])
    }
}
