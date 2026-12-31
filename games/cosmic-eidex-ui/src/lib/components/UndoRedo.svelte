<script lang="ts">
    import { onDestroy } from 'svelte'
    import type { GameAction } from '@tabletop/common'
    import {
        createReplayListTrigger,
        createUndoListTrigger,
        ReplayList,
        UndoList
    } from '@tabletop/frontend-components'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { describeAction } from '$lib/utils/history.js'
    import PhraseText from './PhraseText.svelte'

    const session = getGameSession()
    const id = $props.id()
    const undoListId = `${id}-undo`
    const redoListId = `${id}-redo`
    let undoButton: HTMLButtonElement | undefined = $state()
    let redoButton: HTMLButtonElement | undefined = $state()

    const canUndo = $derived(session.hasLocalSelection || !!session.undoableAction)
    const replayPlan = $derived(session.replayPlan)
    const listPlan = $derived(replayPlan ?? session.redoPlan)
    const blocked = $derived(session.busy || session.isViewingHistory)
    const listsSteps = $derived(!blocked && !!listPlan && listPlan.runnableCount > 0)
    const offered = $derived(
        !session.gameState.result && (canUndo || !!session.redoableAction || !!replayPlan)
    )

    const undoList = createUndoListTrigger(
        () => session,
        () => blocked
    )
    const redoTrigger = createReplayListTrigger(
        () => session,
        () => blocked
    )
    onDestroy(() => {
        undoList.destroy()
        redoTrigger.destroy()
    })
</script>

{#snippet stepText(action: GameAction)}
    <PhraseText phrases={describeAction(action, session.name) ?? []} />
{/snippet}

{#if offered}
    <button
        bind:this={undoButton}
        type="button"
        class="undo"
        aria-haspopup={undoList.offered ? 'dialog' : undefined}
        aria-expanded={undoList.offered ? undoList.shown : undefined}
        aria-controls={undoList.shown ? undoListId : undefined}
        {...undoList.handlers}
        disabled={blocked || !canUndo}>Undo</button
    >
    {#if undoList.shown}
        <UndoList
            targets={session.undoableTargets}
            id={undoListId}
            anchor={undoButton}
            width={320}
            onclose={() => undoList.close()}
        >
            {#snippet step(action)}{@render stepText(action)}{/snippet}
        </UndoList>
    {/if}
    <button
        bind:this={redoButton}
        type="button"
        class="redo"
        aria-haspopup={listsSteps ? 'dialog' : undefined}
        aria-expanded={listsSteps ? session.replayListShown : undefined}
        aria-controls={session.replayListShown ? redoListId : undefined}
        {...redoTrigger.handlers}
        disabled={replayPlan ? !listsSteps : blocked || !session.redoableAction}
        >{replayPlan ? 'Replay' : 'Redo'}</button
    >
    {#if listPlan && session.replayListShown}
        <ReplayList
            plan={listPlan}
            list={replayPlan ? 'replay' : 'redo'}
            id={redoListId}
            anchor={redoButton}
            width={320}
            onclose={() => (session.replayListShown = false)}
        >
            {#snippet step(replayStep)}{@render stepText(replayStep.describedAction)}{/snippet}
        </ReplayList>
    {/if}
{/if}

<style>
    .undo,
    .redo {
        padding: 3px 13px;
        border: 1px solid #f6cf5b;
        border-radius: 999px;
        color: #f6cf5b;
        font-weight: 700;
        cursor: pointer;
    }

    .undo:hover:not(:disabled),
    .redo:hover:not(:disabled) {
        background: rgb(246 207 91 / 0.15);
    }

    .undo:disabled,
    .redo:disabled {
        opacity: 0.4;
        cursor: default;
    }

    @media (max-width: 640px) {
        .undo,
        .redo {
            padding: 2px 9px;
            font-size: 0.8rem;
        }
    }
</style>
