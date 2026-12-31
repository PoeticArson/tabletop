<script lang="ts">
    import type { Snippet } from 'svelte'

    // A choice offered with the prompt it answers. The way on without using a power is quieter.
    let {
        onclick,
        quiet = false,
        disabled = false,
        title,
        children
    }: {
        onclick: () => void
        quiet?: boolean
        disabled?: boolean
        title?: string
        children: Snippet
    } = $props()
</script>

<button type="button" class:quiet {disabled} {title} {onclick}>{@render children()}</button>

<style>
    button {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 34px;
        padding: 4px 16px;
        border: 2px solid #f6cf5b;
        border-radius: 999px;
        background: #f6cf5b;
        color: #1f1d1a;
        font-weight: 700;
        cursor: pointer;
    }

    button:hover:not(:disabled) {
        filter: brightness(1.08);
    }

    button:disabled {
        opacity: 0.45;
        cursor: default;
    }

    .quiet {
        background: transparent;
        color: #f6cf5b;
    }
</style>
