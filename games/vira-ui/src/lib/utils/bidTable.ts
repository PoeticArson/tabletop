import {
    BidColour,
    Contract,
    Contracts,
    offeredBids,
    SuitCategory,
    StockUse,
    type BidOptions,
    type ContractBid,
    type ContractDefinition,
    type PoolRates
} from '@tabletop/vira'
import { betarText, bidText, categoryName, contractName, pinnarText } from './contractText.js'

// The bid table's columns: a suit bid is made plain, in colour or in Preference, and pays the pinnar
// of the trumps named, Common, Second Preference or Preference.
export const ColourColumns: readonly { colour: BidColour; category: SuitCategory }[] = [
    { colour: BidColour.Plain, category: SuitCategory.Common },
    { colour: BidColour.Colour, category: SuitCategory.SecondPreference },
    { colour: BidColour.Preference, category: SuitCategory.Preference }
]

// A suit bid's cell pays the pinnar of its column. A turné, vingel or tringel is one bid across the
// three columns, paying the pinnar of the trumps turned (`turnedPinnar`, Common to Preference).
export type BidCell = {
    bid: ContractBid
    pinnar: number
    category?: SuitCategory
    turnedPinnar?: readonly number[]
}

export type BidRow = {
    contract: Contract
    // The contract's place in the Stockholm table, which orders every bid.
    rank: number
    name: string
    pool: PoolRates
    cells: BidCell[]
}

export type BidGroup = { kind: BidGroupKind; title: string; rows: BidRow[] }

const MisarNames: Partial<Record<Contract, string>> = {
    [Contract.SoloPetiteMisar]: 'Petite',
    [Contract.SoloGrandeMisar]: 'Grande',
    [Contract.SoloPetiteMisarOuverte]: 'Petite ouverte',
    [Contract.SoloPetiteMisarOuverteRoyale]: 'Petite ouverte royale',
    [Contract.SoloGrandeMisarOuverte]: 'Grande ouverte',
    [Contract.SoloGrandeMisarOuverteRoyale]: 'Grande ouverte royale'
}

function rowOf(definition: ContractDefinition): BidRow {
    const { contract, rank } = definition
    if (definition.kind === 'misar') {
        return {
            contract,
            rank,
            name:
                definition.buy === undefined
                    ? (MisarNames[contract] ?? contractName(contract))
                    : `Buy ${definition.buy}`,
            pool: definition.pool,
            cells: [{ bid: { contract }, pinnar: definition.pinnar }]
        }
    }
    if (definition.turned !== undefined) {
        return {
            contract,
            rank,
            name: contractName(contract),
            pool: definition.pool,
            cells: [
                {
                    bid: { contract },
                    pinnar: definition.pinnar[SuitCategory.Common],
                    turnedPinnar: ColourColumns.map(({ category }) => definition.pinnar[category])
                }
            ]
        }
    }
    return {
        contract,
        rank,
        name: contractName(contract),
        pool: definition.pool,
        cells: ColourColumns.map(({ colour, category }) => ({
            bid: { contract, colour },
            pinnar: definition.pinnar[category],
            category
        }))
    }
}

export enum BidGroupKind {
    WithStock = 'withStock',
    Turned = 'turned',
    KopMisar = 'kopMisar',
    Solo = 'solo',
    SoloMisar = 'soloMisar'
}

function groupOf(definition: ContractDefinition): BidGroupKind {
    if (definition.stock === StockUse.Turn) {
        return BidGroupKind.Turned
    }
    if (definition.kind === 'misar') {
        return definition.stock === StockUse.Purchase
            ? BidGroupKind.KopMisar
            : BidGroupKind.SoloMisar
    }
    return definition.stock === StockUse.OpponentsOnly ? BidGroupKind.Solo : BidGroupKind.WithStock
}

// In the order of Gallardo's table.
const GroupTitles: readonly [BidGroupKind, string][] = [
    [BidGroupKind.WithStock, 'With the stock'],
    [BidGroupKind.Turned, 'Turned trumps'],
    [BidGroupKind.KopMisar, 'Köpmisär'],
    [BidGroupKind.Solo, 'Solo'],
    [BidGroupKind.SoloMisar, 'Solo misär']
]

// The contracts the game offers, grouped as on a printed bid table, each in rank order.
export function bidTable(options: BidOptions): BidGroup[] {
    const offered = new Set(offeredBids(options).map((bid) => bid.contract))
    return GroupTitles.map(([kind, title]) => ({
        kind,
        title,
        rows: Contracts.filter(
            (definition) => offered.has(definition.contract) && groupOf(definition) === kind
        ).map(rowOf)
    }))
}

// A cell's tooltip: what the bid pays. "8-spel in colour: 1 pinne from or to each opponent with
// Second Preference trumps. Pool: won +1 bet, lost −1 bet, codille −2 betar".
export function cellTitle(row: BidRow, cell: BidCell): string {
    const pinnar =
        cell.turnedPinnar === undefined
            ? `${pinnarText(cell.pinnar)} from or to each opponent`
            : `${cell.turnedPinnar.join(', ').replace(/, ([^,]*)$/, ' or $1')} pinnar from or to each opponent`
    const trumps =
        cell.turnedPinnar !== undefined
            ? ' with Common, Second Preference or Preference trumps turned'
            : cell.category === undefined
              ? ''
              : ` with ${categoryName(cell.category)} trumps`
    const { won, lost, codille } = row.pool
    const pool = `Pool: won +${betarText(won)}, lost −${betarText(lost)}, codille −${betarText(codille)}`
    return `${bidText(cell.bid)}: ${pinnar}${trumps}. ${pool}`
}
