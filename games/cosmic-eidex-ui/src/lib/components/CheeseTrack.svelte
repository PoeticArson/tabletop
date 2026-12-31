<script lang="ts">
    import { WinningPoints } from '@tabletop/cosmic-eidex'

    // A player's victory points as the holes of a slice of Emmental: a hole fills with the
    // player's color for each point, and the seventh wins.
    let { points, color }: { points: number; color: string } = $props()

    const Holes = [
        { x: 22, y: 38, r: 7 },
        { x: 44, y: 28, r: 8.5 },
        { x: 70, y: 40, r: 7.5 },
        { x: 95, y: 24, r: 9 },
        { x: 121, y: 39, r: 8 },
        { x: 148, y: 24, r: 9.5 },
        { x: 178, y: 32, r: 11 }
    ]
</script>

<svg
    viewBox="0 0 200 56"
    role="img"
    aria-label="{points} of {WinningPoints} victory points"
    style:--earned={color}
>
    <path class="rind" d="M4 34 Q2 50 14 52 H190 Q198 52 198 44 V12 Q198 3 188 4 Z"></path>
    <path class="paste" d="M8 35 Q6 47 15 48 H189 Q194 48 194 43 V13 Q194 7 187 8 Z"></path>
    {#each Holes as hole, index (index)}
        <circle cx={hole.x} cy={hole.y} r={hole.r} class:earned={index < points}></circle>
    {/each}
</svg>

<style>
    svg {
        display: block;
        width: 100%;
        height: auto;
    }

    .rind {
        fill: #c98a1b;
    }

    .paste {
        fill: #f6cf5b;
    }

    circle {
        fill: #e2b23c;
        stroke: #c4932a;
        stroke-width: 1.2;
    }

    .earned {
        fill: var(--earned);
        stroke: #2a2116;
        stroke-width: 1.8;
    }
</style>
