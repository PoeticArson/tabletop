<script lang="ts">
    import { netScore } from '@tabletop/mittlere-jass'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { handChange } from '$lib/utils/scoreSheet.js'

    // A player's tally: sticks and potatoes, the net score, and the last few hands beside it.
    let { playerId }: { playerId: string } = $props()

    const RecentHands = 4

    const gameSession = getGameSession()
    const state = $derived(gameSession.gameState)
    const player = $derived(state.getPlayerState(playerId))
    const fill = $derived(gameSession.colors.getPlayerBgColorValue(playerId))
    const ink = $derived(gameSession.colors.getPlayerTextColorValue(playerId))
    const active = $derived(state.activePlayerIds.includes(playerId))
    const won = $derived(gameSession.wonCardsOf(playerId))
    const recent = $derived(
        gameSession.scoreSheet.rows
            .slice(-RecentHands)
            .map((row) => ({ hand: row.hand, change: handChange(row.result, playerId) }))
    )

    function signed(value: number): string {
        return value > 0 ? `+${value}` : String(value)
    }
</script>

<div class="panel" class:active>
    <div class="name" style:background={fill} style:color={ink}>
        <span class="player">{gameSession.getPlayerName(playerId)}</span>
        <span class="roles">
            {#if active}<span class="turn">Turn</span>{/if}
            {#if state.dealerId === playerId}Dealer{/if}
        </span>
    </div>
    <div class="body">
        <div class="tally">
            <div class="score">
                <span class="label">Score</span>
                <span class="value">{netScore(player)}</span>
            </div>
            {#if recent.length > 0}
                <ol class="recent" aria-label="Last hands">
                    {#each recent as { hand, change } (hand)}
                        <li
                            class:up={change > 0}
                            class:down={change < 0}
                            title="Hand {hand}: {signed(change)}"
                        >
                            {signed(change)}
                        </li>
                    {/each}
                </ol>
            {/if}
        </div>
        <div class="counts">
            <span>{player.sticks} {player.sticks === 1 ? 'stick' : 'sticks'}</span>
            <span>{player.potatoes} {player.potatoes === 1 ? 'potato' : 'potatoes'}</span>
            <span class="cards">{player.handCount} in hand · {won} won</span>
        </div>
    </div>
</div>

<style>
    .panel {
        overflow: hidden;
        border-radius: 10px;
        border: 1px solid #b9ae95;
        background: #fbf8ef;
        color: #2a2116;
        box-shadow: 0 1px 0 rgb(0 0 0 / 0.4);
    }

    /* A thicker gold edge: the border turns gold and an unblurred ring outside it adds the width,
       taking no room, so nothing shifts. */
    .panel.active {
        border-color: #f2c94c;
        box-shadow:
            0 0 0 1px #f2c94c,
            0 1px 0 rgb(0 0 0 / 0.4);
    }

    .name {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        padding: 4px 10px;
        font-weight: 700;
    }

    .player {
        font-size: 1.1rem;
    }

    .roles {
        display: flex;
        align-items: center;
        gap: 6px;
        font-weight: 400;
        font-size: 0.75rem;
        opacity: 0.9;
    }

    .turn {
        padding: 0 6px;
        border-radius: 4px;
        background: #f2c94c;
        color: #2a2116;
        font-weight: 700;
    }

    .body {
        display: flex;
        flex-direction: column;
        padding: 4px 10px 6px;
    }

    .body > * {
        padding: 3px 0;
        border-bottom: 1px solid #e4dccb;
    }

    .body > :last-child {
        border-bottom: none;
    }

    .tally {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
    }

    .score {
        display: flex;
        align-items: baseline;
        gap: 8px;
    }

    .label {
        font-size: 0.7rem;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        opacity: 0.6;
    }

    .value {
        font-size: 1.6rem;
        font-weight: 700;
        line-height: 1;
    }

    .recent {
        display: flex;
        margin: 0;
        padding: 0;
        list-style: none;
        font-size: 0.95rem;
        font-variant-numeric: tabular-nums;
    }

    .recent li {
        min-width: 2.2em;
        padding: 0 4px;
        border-left: 1px solid #e4dccb;
        text-align: right;
    }

    .recent li:last-child {
        font-weight: 700;
    }

    .up {
        color: #2c6e49;
    }

    .down {
        color: #9b2c2c;
    }

    .counts {
        display: flex;
        gap: 10px;
        align-items: baseline;
        font-size: 0.85rem;
    }

    .cards {
        margin-left: auto;
        font-size: 0.8rem;
        opacity: 0.7;
        white-space: nowrap;
    }
</style>
