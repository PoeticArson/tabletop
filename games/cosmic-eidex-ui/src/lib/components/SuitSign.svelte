<script lang="ts">
    import type { Suit } from '@tabletop/cosmic-eidex'
    import { signOf } from '$lib/utils/cardArt.js'

    let { suit }: { suit: Suit } = $props()
</script>

<img src={signOf(suit)} alt="" draggable="false" />

<style>
    img {
        display: block;
        width: 1.15em;
        height: 1.15em;
        max-width: none;
    }
</style>
