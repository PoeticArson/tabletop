<script lang="ts">
    import { Outcome, type HandRecord } from '@tabletop/vira'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { suitSign } from '$lib/utils/cardFaces.js'
    import { betarText, bidText, signed } from '$lib/utils/contractText.js'

    // Each hand on its line: who played what, how it went, what it did to each player's pinnar,
    // and the pool after it.
    const gameSession = getGameSession()
    const state = $derived(gameSession.gameState)
    const columns = $derived(gameSession.seatsFromMe)

    const ResultNames: Readonly<Record<Outcome, string>> = {
        [Outcome.Won]: 'Won',
        [Outcome.Simple]: 'Lost',
        [Outcome.Codille]: 'Codille'
    }

    function resultOf(record: HandRecord): string {
        return record.surrendered ? 'Surr.' : ResultNames[record.settlement.outcome]
    }

    function changeOf(record: HandRecord, playerId: string): number {
        return record.changes.find((change) => change.playerId === playerId)?.pinnar ?? 0
    }
</script>

<table>
    <thead>
        <tr>
            <th scope="col">#</th>
            <th scope="col" class="contract">Contract</th>
            {#each columns as playerId (playerId)}
                <th
                    scope="col"
                    class="player"
                    style:--seat={gameSession.colors.getPlayerBgColorValue(playerId)}
                    title={gameSession.getPlayerName(playerId)}
                    >{gameSession.getPlayerName(playerId).slice(0, 3)}</th
                >
            {/each}
            <th scope="col" title="Betar in the pool">Pool</th>
        </tr>
    </thead>
    <tbody>
        {#each state.ledger as record (record.deal)}
            <tr>
                <td class="deal">{record.deal}</td>
                <td class="contract">
                    <span
                        class="dot"
                        style:background={gameSession.colors.getPlayerBgColorValue(
                            record.declarerId
                        )}
                        title={gameSession.getPlayerName(record.declarerId)}
                    ></span>
                    {bidText(record.bid)}{record.gaskMisar
                        ? ' misär'
                        : record.trump
                          ? ` ${suitSign(record.trump)}`
                          : ''}
                    <span
                        class="result"
                        class:won={!record.surrendered && record.settlement.outcome === Outcome.Won}
                        >{resultOf(record)}{record.secondExchange ? ' (omköp)' : ''}</span
                    >
                </td>
                {#each columns as playerId (playerId)}
                    {@const change = changeOf(record, playerId)}
                    <td class:gain={change > 0} class:loss={change < 0}>{signed(change)}</td>
                {/each}
                <td>{record.pool}</td>
            </tr>
        {:else}
            <tr><td colspan={columns.length + 3} class="empty">No hand played yet.</td></tr>
        {/each}
    </tbody>
    <tfoot>
        <tr>
            <th scope="row" colspan="2">Total</th>
            {#each columns as playerId (playerId)}
                <td>{signed(state.getPlayerState(playerId).balance)}</td>
            {/each}
            <td title={betarText(state.pool)}>{state.pool}</td>
        </tr>
    </tfoot>
</table>

<style>
    table {
        width: 100%;
        border-collapse: collapse;
        font-variant-numeric: tabular-nums;
    }

    th,
    td {
        padding: 2px 4px;
        border-bottom: 1px solid #d8c69d;
        text-align: right;
        vertical-align: top;
    }

    thead th {
        font-size: 0.75rem;
        font-weight: 700;
    }

    .player {
        border-bottom: 3px solid var(--seat);
    }

    .deal {
        color: #8a7346;
    }

    .contract {
        text-align: left;
    }

    .dot {
        display: inline-block;
        width: 8px;
        height: 8px;
        border-radius: 50%;
    }

    .result {
        display: block;
        font-size: 0.75rem;
        color: #9b2c2c;
    }

    .result.won {
        color: #2c6e49;
    }

    .gain {
        color: #2c6e49;
    }

    .loss {
        color: #9b2c2c;
    }

    .empty {
        text-align: center;
        opacity: 0.6;
    }

    tfoot th,
    tfoot td {
        border-top: 2px solid #8a7346;
        border-bottom: none;
        font-weight: 700;
    }

    tfoot th {
        text-align: left;
    }
</style>
