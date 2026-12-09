<script lang="ts">
    import { Suit } from '@tabletop/mittlere-jass'

    // The Swiss suit signs, drawn flat so many can sit on the table at little cost.
    let { suit }: { suit: Suit } = $props()
</script>

<svg class="suit" viewBox="0 0 24 24" aria-hidden="true">
    {#if suit === Suit.Acorns}
        <rect x="11.1" y="1.5" width="1.8" height="4" rx="0.9" fill="#5a3410" />
        <ellipse cx="12" cy="15.5" rx="5.6" ry="7" fill="#c07a2e" stroke="#5a3410" />
        <path d="M5 11.5 Q12 2.5 19 11.5 Z" fill="#6b4218" stroke="#3d240a" />
        <path d="M7.5 9.5 H16.5 M9 7.5 H15" stroke="#3d240a" stroke-width="0.8" />
    {:else if suit === Suit.Shields}
        <path d="M4 3 H20 V12 Q20 19 12 22.5 Q4 19 4 12 Z" fill="#f2c94c" stroke="#2b2620" />
        <path d="M4 3 H20 V9 H4 Z" fill="#2b2620" />
        <path d="M12 9 V22" stroke="#b8322a" stroke-width="2.2" />
    {:else if suit === Suit.Roses}
        <circle cx="12" cy="5.8" r="4.4" fill="#c0392b" />
        <circle cx="18" cy="10.2" r="4.4" fill="#c0392b" />
        <circle cx="15.7" cy="17.3" r="4.4" fill="#c0392b" />
        <circle cx="8.3" cy="17.3" r="4.4" fill="#c0392b" />
        <circle cx="6" cy="10.2" r="4.4" fill="#c0392b" />
        <circle cx="12" cy="12.4" r="4.2" fill="#f2c94c" stroke="#8a2a1f" />
        <circle cx="12" cy="12.4" r="1.6" fill="#8a2a1f" />
    {:else}
        <circle cx="12" cy="3.6" r="2" fill="none" stroke="#7a5a10" stroke-width="1.4" />
        <circle cx="12" cy="13.5" r="8.4" fill="#e0b030" stroke="#7a5a10" />
        <path d="M4.2 12.5 H19.8" stroke="#7a5a10" stroke-width="1.4" />
        <circle cx="12" cy="17.6" r="1.5" fill="#7a5a10" />
        <path d="M12 17.6 V21.5" stroke="#7a5a10" stroke-width="1.2" />
    {/if}
</svg>

<style>
    .suit {
        display: block;
        width: 100%;
        height: 100%;
    }
</style>
