<script lang="ts">
    import { LastTrickPoints, modeTurnedBy, valueOf, type HandResult } from '@tabletop/cosmic-eidex'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { modeName } from '$lib/utils/cardText.js'
    import { signed, verdictText } from '$lib/utils/verdict.js'
    import CardChip from './CardChip.svelte'

    let {
        result,
        hand,
        onclose
    }: { result: HandResult; hand?: number; onclose: () => void } = $props()

    const gameSession = getGameSession()
    const mode = $derived(modeTurnedBy(result.turnedCard))
    const jackpot = $derived(result.jackpot)
    const paysLastTrick = $derived(!result.guggitaler && !result.endedEarly)
    const rows = $derived(
        result.players
            .map((player) => {
                // The jackpot's declarer buried their card in it.
                const inJackpot = player.playerId === jackpot?.playerId
                const buriedPoints = inJackpot ? 0 : valueOf(player.buried, { ...result, mode })
                const jackpotPoints = player.playerId === jackpot?.winnerId ? jackpot.points : 0
                const lastTrick = player.lastTrick && !result.guggitaler ? LastTrickPoints : 0
                return {
                    ...player,
                    inJackpot,
                    buriedPoints,
                    jackpotPoints,
                    bonus: lastTrick,
                    trickPoints: player.points - buriedPoints - jackpotPoints - lastTrick,
                    change: player.after - player.before
                }
            })
            .toSorted((a, b) => b.points - a.points)
    )
</script>

<section class="summary" aria-label="Hand summary">
    <header>
        <h2>{hand === undefined ? 'Hand over' : `Hand ${hand}`} <small
                >{modeName(mode)}{result.guggitaler ? ' · Guggitaler' : ''}</small
            ></h2>
        <button type="button" aria-label="Close" onclick={onclose}>×</button>
    </header>
    <p>{verdictText(result, gameSession.name)}</p>
    <table>
        <thead>
            <tr>
                <th></th>
                <th>Tricks</th>
                <th>Buried</th>
                {#if jackpot}<th>Jackpot</th>{/if}
                {#if paysLastTrick}<th>Last trick</th>{/if}
                <th>Score</th>
                <th>Victory points</th>
            </tr>
        </thead>
        <tbody>
            {#each rows as row (row.playerId)}
                <tr>
                    <th scope="row">
                        <span
                            class="dot"
                            style:background={gameSession.colors.getPlayerBgColorValue(row.playerId)}
                        ></span>{gameSession.getPlayerName(row.playerId)}
                    </th>
                    <td title="{row.tricks} won">{row.trickPoints}</td>
                    <td title={row.inJackpot ? 'It lay in the jackpot' : undefined}
                        ><CardChip cardId={row.buried} />
                        {row.inJackpot ? '→' : row.buriedPoints}</td
                    >
                    {#if jackpot}
                        <td>{row.playerId === jackpot.winnerId ? row.jackpotPoints : ''}</td>
                    {/if}
                    {#if paysLastTrick}<td>{row.bonus > 0 ? row.bonus : ''}</td>{/if}
                    <td class="total">{row.points}</td>
                    <td class="award" class:gain={row.change > 0} class:loss={row.change < 0}>
                        <strong>{row.change === 0 ? '–' : signed(row.change)}</strong>
                        <span>now {row.after}</span>
                    </td>
                </tr>
            {/each}
        </tbody>
    </table>
</section>

<style>
    .summary {
        --size: calc(1rem * var(--summary-scale, 1));
        width: var(--summary-width, 640px);
        max-height: var(--summary-height, none);
        overflow: auto;
        padding: 12px 18px 16px;
        border: 2px solid #c4932a;
        border-radius: 14px;
        background: #fbf6e6;
        color: #2a2116;
        font-size: var(--size);
    }

    header {
        display: flex;
        align-items: center;
        justify-content: space-between;
    }

    h2 {
        font-size: 1.3em;
        font-weight: 800;
    }

    small {
        margin-left: 6px;
        font-size: 0.7em;
        font-weight: 600;
    }

    button {
        width: 1.8em;
        height: 1.8em;
        border-radius: 50%;
        font-size: 1.2em;
        line-height: 1;
        cursor: pointer;
    }

    button:hover {
        background: rgb(0 0 0 / 0.08);
    }

    p {
        margin: 2px 0 10px;
    }

    table {
        width: 100%;
        border-collapse: collapse;
    }

    th,
    td {
        padding: 5px 6px;
        text-align: center;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
    }

    thead th {
        padding-top: 0;
        font-size: 0.75em;
        font-weight: 600;
        white-space: normal;
        vertical-align: bottom;
    }

    tbody tr {
        border-top: 1px solid #e0cf9d;
    }

    tbody th {
        max-width: 9em;
        overflow: hidden;
        text-overflow: ellipsis;
        text-align: left;
        font-weight: 700;
    }

    .dot {
        display: inline-block;
        width: 0.75em;
        height: 0.75em;
        margin-right: 0.45em;
        border-radius: 50%;
    }

    .total {
        font-size: 1.15em;
        font-weight: 800;
    }

    .award span {
        margin-left: 4px;
        font-size: 0.8em;
    }

    .gain strong {
        color: #256b3a;
    }

    .loss strong {
        color: #a3271f;
    }
</style>
