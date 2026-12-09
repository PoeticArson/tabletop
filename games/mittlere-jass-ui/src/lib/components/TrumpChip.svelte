<script lang="ts">
    import type { Suit } from '@tabletop/mittlere-jass'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { capitalized } from '$lib/utils/cardFaces.js'
    import SuitIcon from './SuitIcon.svelte'

    let { trump }: { trump: Suit | undefined } = $props()

    const gameSession = getGameSession()
    const names = $derived(gameSession.cardNames)
</script>

{#if trump}
    <span class="trump" title="{capitalized(names.suit(trump))} are trumps">
        <span class="icon"><SuitIcon suit={trump} style={gameSession.cardStyle} /></span>
        {capitalized(names.suit(trump))} trumps
    </span>
{:else}
    <span class="trump none" title="The first player who cannot follow suit makes trumps"
        >No trumps yet</span
    >
{/if}

<style>
    .trump {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 1px 8px 1px 4px;
        border-radius: 999px;
        border: 1px solid #b9ae95;
        background: #f7f3ec;
        color: #2b2620;
        font-weight: 700;
        box-shadow: 0 1px 0 rgb(0 0 0 / 0.4);
    }

    .trump.none {
        padding-left: 8px;
        background: transparent;
        border-color: rgb(241 231 207 / 0.35);
        color: inherit;
        font-weight: 600;
        box-shadow: none;
        opacity: 0.8;
    }

    .icon {
        width: 1.2em;
        height: 1.2em;
    }
</style>
