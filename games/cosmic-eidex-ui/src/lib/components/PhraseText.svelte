<script lang="ts">
    import type { Phrase } from '$lib/utils/history.js'
    import CardChip from './CardChip.svelte'

    let { phrases }: { phrases: readonly Phrase[] } = $props()
</script>

{#each phrases as phrase, index (index)}{#if typeof phrase === 'string'}{phrase}{:else}<CardChip
            cardId={phrase.cardId}
        />{/if}{/each}
