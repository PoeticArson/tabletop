<script lang="ts">
    import {
        card,
        cardPoints,
        LastTrickPoints,
        MachineState,
        Suit,
        type HandResult,
        type PlayerHandScore
    } from '@tabletop/mittlere-jass'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { describeRule, trumpText } from '$lib/utils/actionDescription.js'
    import { capitalized } from '$lib/utils/cardFaces.js'
    import { handChange } from '$lib/utils/scoreSheet.js'
    import SuitIcon from './SuitIcon.svelte'

    // `hand` is the hand's number; by default the hand just finished.
    let {
        result,
        hand,
        onclose
    }: { result: HandResult; hand?: number; onclose: () => void } = $props()

    const gameSession = getGameSession()
    const sheet = $derived(gameSession.scoreSheet)
    const columns = $derived(gameSession.seatsFromMe)
    const names = $derived(gameSession.names)
    const lastHandScored = $derived(gameSession.machineState === MachineState.EndOfGame)
    const number = $derived(hand ?? gameSession.handsFinished)

    function entryOf(playerId: string) {
        return result.players.find((player) => player.playerId === playerId)
    }

    const SuitOrder = [Suit.Acorns, Suit.Shields, Suit.Roses, Suit.Bells]

    // A player's points by suit, trumps first, each suit's cards from most points to least.
    function pointGroups(entry: PlayerHandScore) {
        const trump = result.trump
        const suits = trump ? [trump, ...SuitOrder.filter((suit) => suit !== trump)] : SuitOrder
        return suits.flatMap((suit) => {
            const cards = entry.pointCards
                .filter((cardId) => card(cardId).suit === suit)
                .map((cardId) => ({
                    index: names.cards.index(card(cardId).rank),
                    points: cardPoints(cardId, trump)
                }))
                .toSorted((a, b) => b.points - a.points)
            const total = cards.reduce((sum, entry) => sum + entry.points, 0)
            return cards.length === 0 ? [] : [{ suit, cards, total }]
        })
    }

    // A player's breakdown opens while the pointer is over their points, and stays open after a
    // click or tap (a phone has no hover) until a second one or a click elsewhere.
    let pinned: string | undefined = $state()

    function onWindowClick(event: MouseEvent) {
        if (
            pinned !== undefined &&
            event.target instanceof Element &&
            !event.target.closest('.points')
        ) {
            pinned = undefined
        }
    }

    function signed(value: number): string {
        return value > 0 ? `+${value}` : String(value)
    }

    function award(sticks: number, potatoes: number): string {
        if (sticks > 0) {
            return sticks === 1 ? '1 stick' : `${sticks} sticks`
        }
        return potatoes === 1 ? '1 potato' : `${potatoes} potatoes`
    }

    // The hand's row in view: the latest at the foot, or an earlier one opened from the history.
    function keepHandInView(element: HTMLElement) {
        void sheet.rows.length
        const row = element.querySelector<HTMLElement>('tr.latest')
        if (hand === undefined || !row) {
            element.scrollTop = element.scrollHeight
            return
        }
        element.scrollTop = row.offsetTop - element.clientHeight / 2
    }
</script>

<svelte:window onclick={onWindowClick} />

<section class="summary" aria-label="Hand summary">
    <header>
        <h2>Hand {number} · {capitalized(trumpText(result, names.cards))}</h2>
        <button type="button" class="close" aria-label="Close the hand summary" onclick={onclose}
            >×</button
        >
    </header>

    <div class="each" style:--players={columns.length}>
        {#each columns as playerId, column (playerId)}
            {@const entry = entryOf(playerId)}
            {#if entry}
                {@const name = gameSession.getPlayerName(playerId)}
                <div class="side">
                    <span class="who">{name}</span>
                    <div
                        class="points"
                        class:open={pinned === playerId}
                        class:first={column === 0}
                        class:last={column === columns.length - 1}
                    >
                        <button
                            type="button"
                            class="count"
                            aria-expanded={pinned === playerId}
                            aria-label="{name}: {entry.points} points. Show how they were made"
                            onclick={() => (pinned = pinned === playerId ? undefined : playerId)}
                            >{entry.points}</button
                        >
                        <div class="breakdown" role="tooltip">
                            <span class="heading">{name}’s points</span>
                            {#each pointGroups(entry) as group (group.suit)}
                                <span class="sign"
                                    ><SuitIcon suit={group.suit} style={gameSession.cardStyle} /></span
                                >
                                <span class="suit">
                                    {capitalized(names.cards.suit(group.suit))}
                                    {#if group.suit === result.trump}<small>trumps</small>{/if}
                                </span>
                                <span class="cards">
                                    {#each group.cards as earned, at (at)}
                                        <span class="card"><b>{earned.index}</b> {earned.points}</span>
                                    {/each}
                                </span>
                                <span class="sum">{group.total}</span>
                            {:else}
                                <span class="none">No cards worth points</span>
                            {/each}
                            {#if entry.lastTrick}
                                <span class="sign"></span>
                                <span class="suit">Last trick</span>
                                <span class="cards"></span>
                                <span class="sum">{LastTrickPoints}</span>
                            {/if}
                            <span class="total">Total</span>
                            <span class="sum total-sum">{entry.points}</span>
                        </div>
                    </div>
                    <span class="who">{entry.tricks} {entry.tricks === 1 ? 'trick' : 'tricks'}</span>
                    <span class="award" class:gain={entry.sticks > 0} class:loss={entry.potatoes > 0}
                        >{award(entry.sticks, entry.potatoes)}</span
                    >
                </div>
            {/if}
        {/each}
    </div>
    <p class="rule">{describeRule(result, names)}.</p>

    <h3>{lastHandScored ? 'Final scores' : 'Scores so far'}</h3>
    <div class="sheet" {@attach keepHandInView}>
        <table>
            <thead>
                <tr>
                    <th class="num">#</th>
                    <th>Trumps</th>
                    {#each columns as playerId (playerId)}
                        <th
                            class="score"
                            style:--seat={gameSession.colors.getPlayerBgColorValue(playerId)}
                        >
                            {gameSession.getPlayerName(playerId)}
                        </th>
                    {/each}
                </tr>
            </thead>
            <tbody>
                {#if !sheet.complete}
                    <tr>
                        <td class="num">…</td>
                        <td class="loading" colspan={1 + columns.length}>Reading earlier hands…</td>
                    </tr>
                {/if}
                {#each sheet.rows as row (row.hand)}
                    <tr class:latest={row.hand === number}>
                        <td class="num">{row.hand}</td>
                        <td>
                            {row.result.trump
                                ? capitalized(names.cards.suit(row.result.trump))
                                : 'None'}
                        </td>
                        {#each columns as playerId (playerId)}
                            {@const change = handChange(row.result, playerId)}
                            <td class="score" class:gain={change > 0} class:loss={change < 0}>
                                {signed(change)}
                            </td>
                        {/each}
                    </tr>
                {/each}
            </tbody>
            <tfoot>
                <tr>
                    <td></td>
                    <td>Total</td>
                    {#each columns as playerId (playerId)}
                        <td class="score">{sheet.totals[playerId]}</td>
                    {/each}
                </tr>
            </tfoot>
        </table>
    </div>
</section>

<style>
    .summary {
        display: flex;
        flex-direction: column;
        gap: 12px;
        box-sizing: border-box;
        width: var(--summary-width, 640px);
        max-height: var(--summary-height, 420px);
        padding: 16px 22px;
        font-size: calc(1.15rem * var(--summary-scale, 1));
        border-radius: 14px;
        background: rgb(16 28 20);
        border: 1px solid rgb(242 201 76 / 0.35);
        box-shadow: 0 6px 0 rgb(0 0 0 / 0.35);
        color: #f1e7cf;
    }

    header {
        display: flex;
        align-items: center;
        gap: 12px;
    }

    .close {
        width: 1.6em;
        height: 1.6em;
        border-radius: 50%;
        font-size: 1.1em;
        line-height: 1;
        opacity: 0.75;
    }

    .close:hover {
        opacity: 1;
        background: rgb(241 231 207 / 0.15);
    }

    h2 {
        flex: 1;
        font-size: 1.3em;
        font-weight: 700;
    }

    h3 {
        font-size: 0.75em;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        opacity: 0.7;
    }

    .each {
        display: grid;
        grid-template-columns: repeat(var(--players), 1fr);
        gap: 12px;
        text-align: center;
    }

    .side {
        display: flex;
        flex-direction: column;
    }

    .who {
        font-size: 0.87em;
        opacity: 0.85;
    }

    .points {
        position: relative;
        align-self: center;
    }

    .count {
        font-size: 2.4em;
        font-weight: 700;
        line-height: 1.1;
        color: #f2c94c;
        cursor: help;
        text-decoration: underline dotted rgb(242 201 76 / 0.5);
        text-decoration-thickness: 2px;
        text-underline-offset: 0.18em;
    }

    .breakdown {
        display: none;
        position: absolute;
        top: calc(100% + 4px);
        left: 50%;
        translate: -50% 0;
        z-index: 5;
        grid-template-columns: 1.1em auto auto auto;
        align-items: center;
        gap: 4px 8px;
        width: max-content;
        max-width: 22em;
        padding: 10px 12px;
        border-radius: 10px;
        background: #f7f3ec;
        color: #2b2620;
        border: 1px solid #b9ae95;
        box-shadow: 0 4px 0 rgb(0 0 0 / 0.35);
        font-size: 0.85em;
        text-align: left;
    }

    /* Bridges the gap above, so the pointer can move onto the breakdown without closing it. */
    .breakdown::before {
        content: '';
        position: absolute;
        top: -6px;
        left: 0;
        right: 0;
        height: 6px;
    }

    .first .breakdown {
        left: 0;
        translate: 0 0;
    }

    .last .breakdown {
        left: auto;
        right: 0;
        translate: 0 0;
    }

    .points:hover .breakdown,
    .points:has(.count:focus-visible) .breakdown,
    .points.open .breakdown {
        display: grid;
    }

    .heading {
        grid-column: 1 / -1;
        font-weight: 700;
    }

    .sign {
        width: 1.1em;
        height: 1.1em;
    }

    .suit {
        white-space: nowrap;
    }

    .suit small {
        margin-left: 2px;
        font-size: 0.75em;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #8a6a10;
    }

    .cards {
        display: flex;
        flex-wrap: wrap;
        gap: 2px 8px;
    }

    .card {
        white-space: nowrap;
    }

    .card b {
        font-weight: 800;
    }

    .sum {
        text-align: right;
        font-variant-numeric: tabular-nums;
        font-weight: 700;
    }

    .none {
        grid-column: 1 / -1;
        font-style: italic;
        opacity: 0.75;
    }

    .total {
        grid-column: 1 / 4;
        padding-top: 4px;
        border-top: 1px solid #b9ae95;
        font-weight: 700;
    }

    .total-sum {
        padding-top: 4px;
        border-top: 1px solid #b9ae95;
    }

    .award {
        font-weight: 700;
    }

    .rule {
        text-align: center;
        font-size: 0.9em;
    }

    .sheet {
        min-height: 0;
        overflow: auto;
        overscroll-behavior: contain;
        scrollbar-color: rgb(241 231 207 / 0.55) rgb(241 231 207 / 0.08);
    }

    table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.9em;
    }

    th,
    td {
        padding: 3px 6px;
        text-align: left;
        white-space: nowrap;
    }

    thead th {
        position: sticky;
        top: 0;
        background: rgb(16 28 20);
        font-weight: 600;
    }

    th.score {
        border-bottom: 3px solid var(--seat);
    }

    .num {
        width: 2em;
        opacity: 0.7;
    }

    .loading {
        font-style: italic;
        opacity: 0.7;
    }

    .score {
        text-align: right;
        font-variant-numeric: tabular-nums;
    }

    .gain {
        color: #8fdcaa;
    }

    .loss {
        color: #f0a093;
    }

    .latest {
        background: rgb(242 201 76 / 0.12);
    }

    tfoot td {
        border-top: 1px solid rgb(241 231 207 / 0.4);
        font-weight: 700;
    }
</style>
