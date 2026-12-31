<script lang="ts">
    import { Direction, isDirection } from '@tabletop/cosmic-eidex'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { modeName, modeSentence } from '$lib/utils/cardText.js'
    import CardChip from './CardChip.svelte'
    import SuitSign from './SuitSign.svelte'

    // The turned card, and how it has this hand played, on card paper so every suit sign reads.
    const gameSession = getGameSession()
    const mode = $derived(gameSession.playMode)
</script>

<span class="turned">Turned <CardChip cardId={gameSession.gameState.turnedCard} /></span>
<span class="mode" title={modeSentence(mode)}>
    {#if isDirection(mode)}
        <svg viewBox="0 0 16 16" aria-hidden="true" class:down={mode === Direction.BottomUp}>
            <path d="M8 2 L14 9 H10.5 V14 H5.5 V9 H2 Z"></path>
        </svg>
    {:else}
        <SuitSign suit={mode} />
    {/if}
    {modeName(mode)}
</span>

<style>
    .turned {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-weight: 600;
        white-space: nowrap;
    }

    .mode {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 1px 10px 1px 7px;
        border-radius: 999px;
        background: #f7f3ec;
        color: #1f1d1a;
        font-weight: 700;
        white-space: nowrap;
    }

    svg {
        width: 1.1em;
        height: 1.1em;
        fill: #b8322a;
    }

    .down {
        rotate: 180deg;
        fill: #2c5f9e;
    }
</style>
