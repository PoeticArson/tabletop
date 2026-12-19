import { assertExists } from '@tabletop/common'
import * as Type from 'typebox'
import { Suit, SuitCategory, Suits, partnerSuit } from './cards.js'

export enum Contract {
    Begar = 'begar',
    SevenSpel = 'sevenSpel',
    EightSpel = 'eightSpel',
    Solo6 = 'solo6',
    NineSpel = 'nineSpel',
    Solo7 = 'solo7',
    Solo8 = 'solo8',
    Vira = 'vira',
    SoloPetiteMisar = 'soloPetiteMisar',
    Solo9 = 'solo9',
    SoloGrandeMisar = 'soloGrandeMisar',
    Solo10 = 'solo10',
    SoloPetiteMisarOuverte = 'soloPetiteMisarOuverte',
    SoloPetiteMisarOuverteRoyale = 'soloPetiteMisarOuverteRoyale',
    Solo11 = 'solo11',
    SoloGrandeMisarOuverte = 'soloGrandeMisarOuverte',
    SoloGrandeMisarOuverteRoyale = 'soloGrandeMisarOuverteRoyale',
    Solo12 = 'solo12',
    SoloVira = 'soloVira'
}

export const ContractSchema = Type.Enum(Contract)

// How the stock is used.
export enum StockUse {
    // Begär and the spel: the declarer exchanges part of the stock, the opponents the rest.
    Purchase = 'purchase',
    // Vira: the declarer takes the whole stock.
    WholeStock = 'wholeStock',
    // Solo: only the opponents exchange.
    OpponentsOnly = 'opponentsOnly'
}

// When a misär declarer's hand is laid face up.
export enum Exposure {
    Closed = 'closed',
    // After the opponents' exchange, before the first lead.
    Ouverte = 'ouverte',
    // Before the opponents' exchange.
    Royale = 'royale'
}

// Betar to or from the pool.
export type PoolRates = {
    readonly won: number
    readonly lost: number
    readonly codille: number
}

type BaseDefinition = {
    readonly contract: Contract
    // Rank in the Stockholm bid table, 1 lowest to 40 highest.
    readonly rank: number
    readonly stock: StockUse
    readonly pool: PoolRates
    // After omköp, the second exchange; only contracts with a partial exchange have it.
    readonly secondExchangePool?: PoolRates
}

export type SuitContractDefinition = BaseDefinition & {
    readonly kind: 'suit'
    readonly tricks: number
    readonly pinnar: Readonly<Record<SuitCategory, number>>
}

export type MisarContractDefinition = BaseDefinition & {
    readonly kind: 'misar'
    // The cards the declarer plays with.
    readonly cards: 12 | 13
    readonly exposure: Exposure
    readonly pinnar: number
}

export type ContractDefinition = SuitContractDefinition | MisarContractDefinition

const SimpleGame: PoolRates = { won: 1, lost: 1, codille: 2 }
const SecondExchange: PoolRates = { won: 0, lost: 3, codille: 5 }

function pinnar(common: number, second: number, preference: number) {
    return {
        [SuitCategory.Common]: common,
        [SuitCategory.SecondPreference]: second,
        [SuitCategory.Preference]: preference
    }
}

function purchase(contract: Contract, rank: number, tricks: number, rates: number[]) {
    const [common = 0, second = 0, preference = 0] = rates
    return {
        contract,
        rank,
        kind: 'suit',
        stock: StockUse.Purchase,
        tricks,
        pool: SimpleGame,
        secondExchangePool: SecondExchange,
        pinnar: pinnar(common, second, preference)
    } as const satisfies SuitContractDefinition
}

function solo(contract: Contract, rank: number, tricks: number, rates: number[]) {
    const [common = 0, second = 0, preference = 0] = rates
    return {
        contract,
        rank,
        kind: 'suit',
        stock: StockUse.OpponentsOnly,
        tricks,
        pool: SimpleGame,
        pinnar: pinnar(common, second, preference)
    } as const satisfies SuitContractDefinition
}

function soloMisar(
    contract: Contract,
    rank: number,
    cards: 12 | 13,
    exposure: Exposure,
    rate: number
) {
    return {
        contract,
        rank,
        kind: 'misar',
        stock: StockUse.OpponentsOnly,
        cards,
        exposure,
        pool: SimpleGame,
        pinnar: rate
    } as const satisfies MisarContractDefinition
}

// The Stockholm Vira Society's table (Pagat), for the contracts offered so far.
export const Contracts: readonly ContractDefinition[] = [
    purchase(Contract.Begar, 1, 6, [0, 0, 1]),
    purchase(Contract.SevenSpel, 3, 7, [0, 0, 1]),
    purchase(Contract.EightSpel, 10, 8, [0, 1, 1]),
    solo(Contract.Solo6, 15, 6, [0, 1, 1]),
    purchase(Contract.NineSpel, 19, 9, [1, 1, 3]),
    solo(Contract.Solo7, 25, 7, [0, 1, 2]),
    solo(Contract.Solo8, 28, 8, [1, 2, 4]),
    {
        contract: Contract.Vira,
        rank: 29,
        kind: 'suit',
        stock: StockUse.WholeStock,
        tricks: 13,
        pool: SimpleGame,
        pinnar: pinnar(2, 4, 8)
    },
    soloMisar(Contract.SoloPetiteMisar, 30, 12, Exposure.Closed, 2),
    solo(Contract.Solo9, 31, 9, [2, 4, 8]),
    soloMisar(Contract.SoloGrandeMisar, 32, 13, Exposure.Closed, 4),
    solo(Contract.Solo10, 33, 10, [4, 8, 16]),
    soloMisar(Contract.SoloPetiteMisarOuverte, 34, 12, Exposure.Ouverte, 8),
    soloMisar(Contract.SoloPetiteMisarOuverteRoyale, 35, 12, Exposure.Royale, 16),
    solo(Contract.Solo11, 36, 11, [8, 16, 32]),
    soloMisar(Contract.SoloGrandeMisarOuverte, 37, 13, Exposure.Ouverte, 24),
    soloMisar(Contract.SoloGrandeMisarOuverteRoyale, 38, 13, Exposure.Royale, 32),
    solo(Contract.Solo12, 39, 12, [16, 32, 64]),
    solo(Contract.SoloVira, 40, 13, [32, 64, 128])
]

const DefinitionsByContract: ReadonlyMap<Contract, ContractDefinition> = new Map(
    Contracts.map((definition) => [definition.contract, definition])
)

export function definitionOf(contract: Contract): ContractDefinition {
    const definition = DefinitionsByContract.get(contract)
    assertExists(definition, `No contract ${contract}`)
    return definition
}

export function isSuitContract(contract: Contract): boolean {
    return definitionOf(contract).kind === 'suit'
}

// In the bidding a suit contract is made plain, in colour (Preference or Second Preference trumps)
// or in Preference, each outbidding the one before.
export enum BidColour {
    Plain = 'plain',
    Colour = 'colour',
    Preference = 'preference'
}

export const BidColourSchema = Type.Enum(BidColour)

const BidColours: readonly BidColour[] = [BidColour.Plain, BidColour.Colour, BidColour.Preference]

export type ContractBid = Type.Static<typeof ContractBid>
export const ContractBid = Type.Object({
    contract: ContractSchema,
    // Suit contracts only.
    colour: Type.Optional(BidColourSchema)
})

export function isWellFormedBid(bid: ContractBid): boolean {
    return isSuitContract(bid.contract) === (bid.colour !== undefined)
}

export function bidValue(bid: ContractBid): number {
    return (
        definitionOf(bid.contract).rank * BidColours.length +
        (bid.colour === undefined ? 0 : BidColours.indexOf(bid.colour))
    )
}

export function sameBid(a: ContractBid, b: ContractBid): boolean {
    return a.contract === b.contract && a.colour === b.colour
}

// Every bid offered, lowest first.
export const BidLadder: readonly ContractBid[] = Contracts.flatMap((definition) =>
    definition.kind === 'suit'
        ? BidColours.map((colour) => ({ contract: definition.contract, colour }))
        : [{ contract: definition.contract }]
)

export function trumpsAllowed(colour: BidColour, preference: Suit): Suit[] {
    switch (colour) {
        case BidColour.Plain:
            return [...Suits]
        case BidColour.Colour:
            return [preference, partnerSuit(preference)]
        case BidColour.Preference:
            return [preference]
    }
}

// The rate a surrendered solo pays: Common, unless it was bid in colour or in Preference.
export function surrenderCategory(colour: BidColour | undefined): SuitCategory {
    switch (colour) {
        case BidColour.Colour:
            return SuitCategory.SecondPreference
        case BidColour.Preference:
            return SuitCategory.Preference
        default:
            return SuitCategory.Common
    }
}
