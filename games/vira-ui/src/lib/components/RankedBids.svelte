<script lang="ts">
    import { MachineState, partnerSuit, sameBid, suitOf, type ContractBid } from '@tabletop/vira'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import {
        BidGroupKind,
        bidTable,
        cellTitle,
        RankedSlots,
        rankedBands,
        type BidCell,
        type BidRow
    } from '$lib/utils/bidTable.js'
    import ContractTerms from './ContractTerms.svelte'
    import SuitIcon from './SuitIcon.svelte'

    // The bid menu where there is room: the printed table in Ray Gallardo's layout, read band by
    // band from 1 to 40. A bid open to the player is a button that picks it or bids, as To bid
    // says; the rest fade. The high bid carries a pawn in its bidder's colour.
    const gameSession = getGameSession()
    const game = $derived(gameSession.gameState)
    const preference = $derived(suitOf(game.preferenceCard))
    const groups = $derived(bidTable({ tringel: game.tringel }))
    const bands = $derived(rankedBands(groups))
    const high = $derived(game.auction.high)
    const upgrading = $derived(game.machineState === MachineState.Upgrading)
    const pawnFill = $derived(
        high ? gameSession.colors.getPlayerBgColorValue(high.playerId) : 'transparent'
    )
    // Köpmisär has one column of pinnar; every other group three.
    const columnsOf = (slot: number) => (RankedSlots[slot] === BidGroupKind.KopMisar ? 1 : 3)
    // Solo misär's names run across Buying and Turned trumps, its pinnar in Turned trumps' last
    // column: Buying's name and three columns, the gap, Turned trumps' rank, name and two columns.
    const MisarNameColumns = 9

    function isOpen(bid: ContractBid): boolean {
        return gameSession.tableBids.some((offered) => sameBid(offered, bid))
    }

    function isPicked(bid: ContractBid): boolean {
        return gameSession.pickedBid !== undefined && sameBid(gameSession.pickedBid, bid)
    }

    function isHigh(bid: ContractBid): boolean {
        return high !== undefined && sameBid(high.bid, bid)
    }

    function titleOf(kind: BidGroupKind): string {
        return groups.find((group) => group.kind === kind)?.title ?? ''
    }
</script>

{#snippet cell(row: BidRow, cell: BidCell)}
    {@const pinnar = cell.turnedPinnar ?? [cell.pinnar]}
    <td class="cell" class:turned={pinnar.length > 1} colspan={pinnar.length}>
        {#if isOpen(cell.bid)}
            <button
                type="button"
                class="bid"
                class:picked={isPicked(cell.bid)}
                class:hold={isHigh(cell.bid)}
                aria-label="{isHigh(cell.bid) ? (upgrading ? 'Keep. ' : 'Hold. ') : ''}{cellTitle(
                    row,
                    cell
                )}"
                title={cellTitle(row, cell)}
                onclick={() => gameSession.pickOrBid(cell.bid)}
                >{#each pinnar as amount, index (index)}<span class="amount">{amount}</span
                    >{/each}</button
            >
        {:else}
            <span class="value" title={cellTitle(row, cell)}
                >{#each pinnar as amount, index (index)}<span class="amount">{amount}</span
                    >{/each}</span
            >
        {/if}
        {#if isHigh(cell.bid)}
            <svg class="pawn" viewBox="-16 -22 32 40" aria-hidden="true">
                <path
                    d="M-11 12 C-9 0 -5 -3 -5 -8 A7 7 0 1 1 5 -8 C5 -3 9 0 11 12 Z"
                    fill={pawnFill}
                    stroke="#1b1206"
                    stroke-width="1.6"
                ></path>
            </svg>
        {/if}
    </td>
{/snippet}

{#snippet name(row: BidRow, colspan: number)}
    <td class="rank">{row.rank}</td>
    <th scope="row" class="name" {colspan}
        ><ContractTerms contract={row.contract}>{row.name}</ContractTerms></th
    >
{/snippet}

{#snippet slot(index: number, row: BidRow | undefined)}
    {#if index > 0}<td class="gap"></td>{/if}
    {#if row}
        {@render name(row, 1)}
        {#each row.cells as one (one.bid.colour ?? 'one')}
            {@render cell(row, one)}
        {/each}
        <!-- Gök has one cell among gask's three: the others are dots, as printed. -->
        {#each { length: columnsOf(index) - row.cells.reduce((count, one) => count + (one.turnedPinnar?.length ?? 1), 0) }, dot (dot)}
            <td class="cell empty" aria-hidden="true">•</td>
        {/each}
    {:else}
        <td class="blank" colspan={2 + columnsOf(index)}></td>
    {/if}
{/snippet}

<div class="sheet">
    <table>
        <thead>
            <tr>
                {#each RankedSlots as kind, index (kind)}
                    {#if index > 0}<th class="gap"></th>{/if}
                    <th class="caption" colspan={2 + columnsOf(index)}>{titleOf(kind)}</th>
                {/each}
            </tr>
            <tr class="columns">
                {#each RankedSlots as kind, index (kind)}
                    {#if index > 0}<th class="gap"></th>{/if}
                    <th colspan="2"></th>
                    {#if kind === BidGroupKind.KopMisar}
                        <th class="column">Pinnar</th>
                    {:else if kind === BidGroupKind.Turned}
                        <th class="column" title="Common trumps turned">Common</th>
                        <th class="column" title="Second Preference trumps turned"
                            ><span class="signs"><SuitIcon suit={partnerSuit(preference)} /></span
                            ></th
                        >
                        <th class="column" title="Preference trumps turned"
                            ><span class="signs"><SuitIcon suit={preference} /></span></th
                        >
                    {:else}
                        <th class="column" title="Bid plain">Plain</th>
                        <th class="column" title="Bid in colour"
                            ><span class="signs"
                                ><SuitIcon suit={preference} /><SuitIcon
                                    suit={partnerSuit(preference)}
                                /></span
                            ></th
                        >
                        <th class="column" title="Bid in Preference"
                            ><span class="signs"><SuitIcon suit={preference} /></span></th
                        >
                    {/if}
                {/each}
            </tr>
        </thead>
        <tbody>
            {#each bands as band, index (index)}
                <tr>
                    {#if band.misar}
                        {@render name(band.misar, MisarNameColumns)}
                        {#each band.misar.cells as one (one.bid.colour ?? 'one')}
                            {@render cell(band.misar, one)}
                        {/each}
                    {:else if band.misarHeading}
                        <th class="caption sub" colspan={MisarNameColumns + 1}
                            >{titleOf(BidGroupKind.SoloMisar)}</th
                        >
                        <th class="column sub">Pinnar</th>
                    {:else}
                        {@render slot(0, band.slots[0])}
                        {@render slot(1, band.slots[1])}
                    {/if}
                    {#each [2, 3, 4] as index (index)}
                        {@render slot(index, band.slots[index])}
                    {/each}
                </tr>
            {/each}
        </tbody>
    </table>
</div>

<style>
    /* The printed card stock of the board's bid table, inside the menu. */
    .sheet {
        padding: 6px 12px 8px;
        border-radius: 8px;
        border: 2px solid #8a7346;
        background: #f4ead2;
        color: #3d2f18;
        font-family: Georgia, 'Times New Roman', serif;
    }

    table {
        border-collapse: collapse;
    }

    th,
    td {
        height: 22px;
        padding: 0;
        border-bottom: 1px solid #d8c69d;
    }

    .gap,
    .blank {
        border-bottom: 0;
    }

    .gap {
        width: 14px;
        min-width: 14px;
    }

    .caption {
        height: 20px;
        border-bottom: 0;
        font-size: 0.75rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        text-align: left;
        white-space: nowrap;
        color: #6b5530;
        vertical-align: bottom;
    }

    .columns th,
    .sub {
        height: 20px;
        border-bottom: 1.5px solid #b59f6e;
        font-size: 0.72rem;
        font-weight: 600;
    }

    .columns .gap {
        border-bottom: 0;
    }

    /* The headings stick under the menu's title (30px) as the bands scroll. */
    thead th {
        position: sticky;
        top: 30px;
        z-index: 1;
        background: #f4ead2;
    }

    .columns th {
        top: 50px;
    }

    .column {
        width: 40px;
        text-align: center;
    }

    .signs {
        display: inline-flex;
        gap: 1px;
        height: 14px;
        vertical-align: middle;
    }

    .signs :global(.suit) {
        width: 14px;
        height: 14px;
    }

    .rank {
        width: 20px;
        font-size: 0.65rem;
        text-align: center;
        color: #8a7346;
    }

    .name {
        padding-right: 8px;
        font-size: 0.85rem;
        font-weight: 600;
        text-align: left;
        white-space: nowrap;
    }

    .cell {
        position: relative;
        width: 40px;
        text-align: center;
        border-left: 1px solid #e2d4b0;
    }

    .value,
    .bid {
        display: inline-grid;
        place-items: center;
        width: 34px;
        height: 19px;
        border-radius: 5px;
        line-height: 1;
        font-size: 0.9rem;
        font-variant-numeric: tabular-nums;
    }

    .value {
        opacity: 0.35;
    }

    .empty {
        font-size: 0.7rem;
        color: #b59f6e;
    }

    /* A turned contract is one bid across the three columns, its pinnar under each. */
    .turned .value,
    .turned .bid {
        display: inline-flex;
        justify-content: space-around;
        width: 114px;
    }

    .amount {
        display: inline-block;
        min-width: 1ch;
    }

    .bid {
        border: 2px solid #c79a2b;
        background: #fff7df;
        color: #3d2f18;
        font-weight: 700;
        cursor: pointer;
    }

    .bid:hover {
        background: #f7dd8f;
    }

    .bid.hold {
        border-style: dashed;
    }

    .bid.picked {
        border-color: #2c6e49;
        background: #bfe3c9;
    }

    /* The high bid's pawn stands at the cell's right edge, clear of its number. */
    .pawn {
        position: absolute;
        right: -6px;
        top: -4px;
        width: 14px;
        height: 18px;
        pointer-events: none;
    }
</style>
