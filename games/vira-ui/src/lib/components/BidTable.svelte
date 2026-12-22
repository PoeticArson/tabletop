<script lang="ts">
    import {
        BidColour,
        MachineState,
        partnerSuit,
        sameBid,
        suitOf,
        type ContractBid
    } from '@tabletop/vira'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import {
        BidGroupKind,
        bidTable,
        cellTitle,
        ColourColumns,
        columnsOf,
        spanOf
    } from '$lib/utils/bidTable.js'
    import { colourName } from '$lib/utils/contractText.js'
    import ContractTerms from './ContractTerms.svelte'
    import SuitIcon from './SuitIcon.svelte'

    // The printed bid table in the middle of the table for the auction: a pawn in the bidder's
    // colour marks the high bid. Bids are made in the bid menu; here the bids open to the player
    // are ringed and the one they have picked is green. Stacked, on phones, the six groups lie in
    // two rows of three, column over column.
    let { stacked = false }: { stacked?: boolean } = $props()

    const gameSession = getGameSession()
    const state = $derived(gameSession.gameState)
    const groups = $derived(bidTable({ tringel: state.tringel }))
    const upgrading = $derived(state.machineState === MachineState.Upgrading)
    // The pawn animator shows a new high bid before the state swap.
    const high = $derived(gameSession.shownHigh)
    const preference = $derived(suitOf(state.preferenceCard))
    const bidding = $derived(gameSession.tableBids.length > 0)
    const pawnFill = $derived(
        high ? gameSession.colors.getPlayerBgColorValue(high.playerId) : 'transparent'
    )

    function isBiddable(bid: ContractBid): boolean {
        return gameSession.tableBids.some((offered) => sameBid(offered, bid))
    }

    function isPicked(bid: ContractBid): boolean {
        return gameSession.pickedBid !== undefined && sameBid(gameSession.pickedBid, bid)
    }

    function isHigh(bid: ContractBid): boolean {
        return high !== undefined && sameBid(high.bid, bid)
    }
</script>

<div class="bid-table" class:bidding class:stacked aria-label="Bid table">
    {#each groups as group (group.title)}
        <table class="group">
            <caption>{group.title}</caption>
            <thead>
                <tr>
                    <th scope="col" colspan="2"></th>
                    {#if group.kind === BidGroupKind.Turned}
                        <th scope="col" class="column turned-column" title="Common trumps turned"
                            >Common</th
                        >
                        <th
                            scope="col"
                            class="column turned-column"
                            title="Second Preference trumps turned"
                        >
                            <span class="signs"><SuitIcon suit={partnerSuit(preference)} /></span>
                        </th>
                        <th
                            scope="col"
                            class="column turned-column"
                            title="Preference trumps turned"
                        >
                            <span class="signs"><SuitIcon suit={preference} /></span>
                        </th>
                    {:else if columnsOf(group) === 1}
                        <th scope="col" class="column">Pinnar</th>
                    {:else}
                        {#each ColourColumns as { colour } (colour)}
                            <th scope="col" class="column" title="Bid {colourName(colour)}">
                                {#if colour === BidColour.Plain}
                                    Plain
                                {:else if colour === BidColour.Colour}
                                    <span class="signs"
                                        ><SuitIcon suit={preference} /><SuitIcon
                                            suit={partnerSuit(preference)}
                                        /></span
                                    >
                                {:else}
                                    <span class="signs"><SuitIcon suit={preference} /></span>
                                {/if}
                            </th>
                        {/each}
                    {/if}
                </tr>
            </thead>
            <tbody>
                {#each group.rows as row (row.contract)}
                    <tr>
                        <td class="rank">{row.rank}</td>
                        <th scope="row" class="name">
                            <ContractTerms contract={row.contract}>{row.name}</ContractTerms>
                        </th>
                        {#each row.cells as cell (cell.bid.colour ?? 'misar')}
                            {@const biddable = isBiddable(cell.bid)}
                            {@const pinnar = cell.turnedPinnar ?? [cell.pinnar]}
                            <td
                                class="cell"
                                class:turned={cell.turnedPinnar !== undefined}
                                colspan={pinnar.length}
                                class:high={isHigh(cell.bid)}
                            >
                                {#if biddable}
                                    <span
                                        class="bid"
                                        class:picked={isPicked(cell.bid)}
                                        class:hold={isHigh(cell.bid)}
                                        title="{isHigh(cell.bid)
                                            ? upgrading
                                                ? 'Keep. '
                                                : 'Hold. '
                                            : ''}{cellTitle(row, cell)}"
                                        >{#each pinnar as value, index (index)}<span class="amount"
                                                >{value}</span
                                            >{/each}</span
                                    >
                                {:else}
                                    <span
                                        class="value"
                                        class:closed={bidding}
                                        title={cellTitle(row, cell)}
                                        >{#each pinnar as value, index (index)}<span class="amount"
                                                >{value}</span
                                            >{/each}</span
                                    >
                                {/if}
                                {#if isHigh(cell.bid)}
                                    <span class="pawn-spot" aria-hidden="true"
                                        ><span
                                            class="pawn"
                                            {@attach gameSession.pawnAnimator.pawn()}
                                            ><svg viewBox="-16 -22 32 40">
                                                <ellipse
                                                    cx="0"
                                                    cy="12"
                                                    rx="13"
                                                    ry="5"
                                                    fill="rgb(0 0 0 / 0.35)"
                                                ></ellipse>
                                                <path
                                                    d="M-11 12 C-9 0 -5 -3 -5 -8 A7 7 0 1 1 5 -8 C5 -3 9 0 11 12 Z"
                                                    fill={pawnFill}
                                                    stroke="#1b1206"
                                                    stroke-width="1.6"
                                                ></path>
                                            </svg></span
                                        ></span
                                    >
                                {/if}
                            </td>
                        {/each}
                        <!-- Gök has one cell among gask's three: the others are empty, as printed. -->
                        {#each { length: columnsOf(group) - spanOf(row) }, index (index)}
                            <td class="cell empty" aria-hidden="true">•</td>
                        {/each}
                    </tr>
                {/each}
            </tbody>
        </table>
    {/each}
</div>

<style>
    /* Printed card stock on the table: flat fills and hairlines, nothing drawn offscreen
       (docs/phone-rendering.md). */
    .bid-table {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 12px 12px 14px;
        border-radius: 12px;
        border: 2px solid #8a7346;
        background: #f4ead2;
        color: #3d2f18;
        font-family: Georgia, 'Times New Roman', serif;
    }

    /* In a row, its natural width, not squeezed by its place on the board: squeezed, the bids
       touched. Stacked, it is narrow enough already. */
    .bid-table:not(.stacked) {
        width: max-content;
    }

    .stacked {
        display: grid;
        grid-template-columns: repeat(3, auto);
        row-gap: 8px;
        padding: 8px 12px 10px;
    }

    .stacked td,
    .stacked tbody th {
        height: 28px;
    }

    .group {
        border-collapse: collapse;
    }

    caption {
        padding-bottom: 4px;
        font-size: 0.8rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        text-align: left;
        color: #6b5530;
    }

    th,
    td {
        height: 32px;
        padding: 0;
        border-bottom: 1px solid #d8c69d;
    }

    thead th {
        height: 24px;
        border-bottom: 1.5px solid #b59f6e;
        font-size: 0.75rem;
        font-weight: 600;
    }

    .column {
        width: 38px;
        text-align: center;
    }

    /* Turned trumps' three columns share the width "Common" needs, so the thirds of a turned bid
       (162px, with the 6px the other bids leave) sit under their headings. */
    .turned-column {
        width: 56px;
    }

    .signs {
        display: inline-flex;
        gap: 1px;
        width: auto;
        height: 15px;
        vertical-align: middle;
    }

    .signs :global(.suit) {
        width: 15px;
        height: 15px;
    }

    /* Its padding keeps the rank off the name however narrow the table. */
    .rank {
        width: 12px;
        padding-right: 4px;
        font-size: 0.65rem;
        text-align: right;
        color: #8a7346;
    }

    .name {
        padding-right: 8px;
        font-size: 0.9rem;
        font-weight: 600;
        text-align: left;
        white-space: nowrap;
    }

    .cell {
        position: relative;
        width: 38px;
        text-align: center;
        border-left: 1px solid #e2d4b0;
    }

    .value,
    .bid {
        display: inline-grid;
        place-items: center;
        width: 34px;
        height: 26px;
        border-radius: 5px;
        font-size: 0.95rem;
        font-variant-numeric: tabular-nums;
    }

    .empty {
        font-size: 0.7rem;
        color: #b59f6e;
    }

    .value.closed {
        opacity: 0.35;
    }

    /* A turned contract is one bid across the three columns: its pinnar in equal thirds, each
       under its column's heading. */
    .turned .value,
    .turned .bid {
        grid-template-columns: repeat(3, 1fr);
        width: 162px;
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
    }

    .bid.picked {
        border-color: #2c6e49;
        background: #bfe3c9;
    }

    /* The pawn stands on the high bid, over its number. The spot centres it; the pawn inside is
       the pawn animator's, which owns its transform. */
    .pawn-spot {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 26px;
        height: 32px;
        transform: translate(-50%, -62%);
        pointer-events: none;
    }

    .pawn {
        display: block;
        width: 100%;
        height: 100%;
    }

    .pawn svg {
        display: block;
        width: 100%;
        height: 100%;
    }

    .high .value,
    .high .bid {
        color: transparent;
    }
</style>
