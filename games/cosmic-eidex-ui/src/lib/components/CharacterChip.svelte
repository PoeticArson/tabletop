<script lang="ts">
    import type { Character } from '@tabletop/cosmic-eidex'
    import { characterName, CharacterTexts } from '$lib/utils/characterText.js'
    import Card from './Card.svelte'

    // A player's Cosmic Character: a small card and its name. A press opens the card and its power.
    let { character }: { character: Character } = $props()

    let dialog: HTMLDialogElement | undefined = $state()
    const name = $derived(characterName(character))

    function onDialogClick(event: MouseEvent) {
        if (event.target === dialog) {
            dialog?.close()
        }
    }
</script>

<button
    type="button"
    class="chip"
    aria-haspopup="dialog"
    title={CharacterTexts[character].power}
    onclick={() => dialog?.showModal()}
>
    <span class="art"><Card cardId={character} /></span>{name}
</button>

<dialog bind:this={dialog} aria-label={name} onclick={onDialogClick}>
    <div class="character">
        <div class="face"><Card cardId={character} /></div>
        <div class="text">
            <h2>{name}</h2>
            <p>{CharacterTexts[character].power}</p>
            <button type="button" class="close" onclick={() => dialog?.close()}>Close</button>
        </div>
    </div>
</dialog>

<style>
    .chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        max-width: 100%;
        padding: 2px 9px 2px 4px;
        border-radius: 6px;
        background: #f7f3ec;
        color: #1f1d1a;
        font-weight: 700;
        line-height: 1.2;
        white-space: nowrap;
        cursor: pointer;
    }

    .chip:hover {
        background: #fff;
    }

    .art {
        --card-w: 1.35em;
        display: block;
        width: var(--card-w);
        border-radius: 2px;
        outline: 1px solid rgb(0 0 0 / 0.25);
    }

    dialog {
        width: min(560px, calc(100vw - 24px));
        max-height: calc(100dvh - 32px);
        margin: auto;
        padding: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        border: 2px solid #c4932a;
        border-radius: 14px;
        background: #fbf6e6;
        color: #2a2116;
        font-size: 1rem;
        font-weight: 400;
        text-align: left;
        white-space: normal;
    }

    dialog::backdrop {
        background: rgb(0 0 0 / 0.6);
    }

    .character {
        display: flex;
        gap: 18px;
        padding: 18px;
    }

    .face {
        --card-w: min(210px, 38vw);
        flex: none;
        width: var(--card-w);
    }

    .text {
        display: flex;
        flex-direction: column;
        gap: 8px;
        line-height: 1.45;
    }

    h2 {
        font-size: 1.4rem;
        font-weight: 800;
    }

    .close {
        align-self: flex-start;
        margin-top: auto;
        padding: 6px 16px;
        border: 1px solid #c4932a;
        border-radius: 999px;
        font-weight: 700;
        cursor: pointer;
    }
</style>
