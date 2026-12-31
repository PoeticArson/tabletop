<script lang="ts">
    import { card } from '@tabletop/cosmic-eidex'
    import { cardName, printedIndex } from '$lib/utils/cardText.js'
    import SuitSign from './SuitSign.svelte'

    // A card named in text: its printed index and suit sign on card paper.
    let { cardId }: { cardId: string } = $props()

    const found = $derived(card(cardId))
</script>

<span class="chip" role="img" title={cardName(cardId)} aria-label={cardName(cardId)}
    >{printedIndex(found.rank)}<SuitSign suit={found.suit} /></span
>

<style>
    .chip {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        padding: 0 3px 0 4px;
        border-radius: 3px;
        background: #f7f3ec;
        color: #1f1d1a;
        font-weight: 700;
        line-height: 1.35;
        vertical-align: bottom;
    }
</style>
