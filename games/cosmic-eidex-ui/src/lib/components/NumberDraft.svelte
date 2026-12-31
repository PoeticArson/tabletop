<script lang="ts">
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import ChoiceButton from './ChoiceButton.svelte'

    // A number to announce: a slider with a step either way, and the button that announces it.
    let {
        label,
        lowest,
        highest,
        announces,
        onannounce
    }: {
        label: string
        lowest: number
        highest: number
        announces: string
        onannounce: () => void
    } = $props()

    const gameSession = getGameSession()
    const value = $derived(gameSession.numberDraft)
</script>

<button
    type="button"
    class="step"
    aria-label="Lower"
    disabled={value <= lowest}
    onclick={() => gameSession.draftNumber(value - 1)}>−</button
>
<input
    type="range"
    aria-label={label}
    min={lowest}
    max={highest}
    {value}
    oninput={(event) => gameSession.draftNumber(Number(event.currentTarget.value))}
/>
<button
    type="button"
    class="step"
    aria-label="Higher"
    disabled={value >= highest}
    onclick={() => gameSession.draftNumber(value + 1)}>+</button
>
<ChoiceButton onclick={onannounce}><span class="number">{announces} {value}</span></ChoiceButton>

<style>
    input {
        width: min(260px, 40vw);
        accent-color: #f6cf5b;
    }

    .step {
        width: 34px;
        height: 34px;
        border: 2px solid #f6cf5b;
        border-radius: 50%;
        color: #f6cf5b;
        font-size: 1.2rem;
        font-weight: 700;
        line-height: 1;
        cursor: pointer;
    }

    .step:disabled {
        opacity: 0.4;
        cursor: default;
    }

    .number {
        min-width: 5.6em;
        text-align: center;
        font-variant-numeric: tabular-nums;
    }
</style>
