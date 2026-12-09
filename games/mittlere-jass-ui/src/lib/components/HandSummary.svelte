<script lang="ts">
    import { MachineState, type HandResult } from '@tabletop/mittlere-jass'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { describeRule, trumpText } from '$lib/utils/actionDescription.js'
    import { handChange } from '$lib/utils/scoreSheet.js'

    // `hand` is the hand's number; by default the hand just finished.
    let {
        result,
        hand,
        onclose
    }: { result: HandResult; hand?: number; onclose: () => void } = $props()

    const gameSession = getGameSession()
    const sheet = $derived(gameSession.scoreSheet)
    const columns = $derived(gameSession.seatsFromMe)
    const names = { name: (playerId: string) => gameSession.getPlayerName(playerId) }
    const lastHandScored = $derived(gameSession.machineState === MachineState.EndOfGame)
    const number = $derived(hand ?? gameSession.handsFinished)

    function entryOf(playerId: string) {
        return result.players.find((player) => player.playerId === playerId)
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

<section class="summary" aria-label="Hand summary">
    <header>
        <h2>Hand {number} · {trumpText(result)}</h2>
        <button type="button" class="close" aria-label="Close the hand summary" onclick={onclose}
            >×</button
        >
    </header>

    <div class="each" style:--players={columns.length}>
        {#each columns as playerId (playerId)}
            {@const entry = entryOf(playerId)}
            {#if entry}
                <div class="side">
                    <span class="who">{gameSession.getPlayerName(playerId)}</span>
                    <span class="count">{entry.points}</span>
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
                        <td>{row.result.trump ?? 'none'}</td>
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

    .count {
        font-size: 2.4em;
        font-weight: 700;
        line-height: 1.1;
        color: #f2c94c;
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
