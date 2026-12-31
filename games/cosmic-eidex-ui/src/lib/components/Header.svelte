<script lang="ts">
    import { PlayerName } from '@tabletop/frontend-components'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import ModeChip from './ModeChip.svelte'
    import RulesHelp from './RulesHelp.svelte'
    import SettingsMenu from './SettingsMenu.svelte'
    import UndoRedo from './UndoRedo.svelte'

    const gameSession = getGameSession()
    const state = $derived(gameSession.gameState)
    const [turnPlayerId] = $derived(state.activePlayerIds)
</script>

<div class="header">
    <div class="who">
        {#if gameSession.isViewingHistory}
            History
        {:else if state.result}
            End of game
        {:else if gameSession.isMyTurn}
            Your turn
        {:else if gameSession.isBurying}
            Burying cards
        {:else if state.activePlayerIds.length > 1}
            Tea Party
        {:else if turnPlayerId}
            <PlayerName playerId={turnPlayerId} possessive={true} /> turn
        {/if}
    </div>
    <div class="middle">
        <span>Hand {state.handNumber()}</span>
        <ModeChip />
    </div>
    <div class="end">
        <UndoRedo />
        <SettingsMenu />
        <RulesHelp />
    </div>
</div>

<style>
    .header {
        display: grid;
        grid-template-columns: 1fr auto 1fr;
        align-items: center;
        gap: 12px;
        height: 46px;
        padding: 0 14px;
        font-weight: 700;
    }

    .who {
        overflow: hidden;
        text-overflow: ellipsis;
        font-size: 1.15rem;
        color: #f6cf5b;
        white-space: nowrap;
    }

    .middle {
        display: flex;
        gap: 12px;
        align-items: center;
        font-size: 0.95rem;
        white-space: nowrap;
    }

    .end {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
    }

    /* The hand and how it is played take a line of their own below, clear of the buttons. */
    @media (max-width: 640px) {
        .header {
            grid-template-columns: 1fr auto;
            height: auto;
            gap: 3px 6px;
            padding: 3px 8px;
        }

        .who {
            font-size: 0.95rem;
        }

        .middle {
            grid-row: 2;
            grid-column: 1 / -1;
            font-size: 0.8rem;
        }

        .end {
            gap: 6px;
        }
    }
</style>
