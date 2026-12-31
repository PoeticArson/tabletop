<script lang="ts">
    import { MachineState, WinningPoints } from '@tabletop/cosmic-eidex'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import CharacterChip from './CharacterChip.svelte'
    import CheeseTrack from './CheeseTrack.svelte'

    let { playerId }: { playerId: string } = $props()

    const gameSession = getGameSession()
    const state = $derived(gameSession.gameState)
    const player = $derived(state.getPlayerState(playerId))
    const fill = $derived(gameSession.colors.getPlayerBgColorValue(playerId))
    const ink = $derived(gameSession.colors.getPlayerTextColorValue(playerId))
    const active = $derived(state.activePlayerIds.includes(playerId))
    const tricks = $derived(state.tricksWonBy(playerId).length)
    const togo = $derived(Math.max(WinningPoints - player.victoryPoints, 0))
    const over = $derived(state.machineState === MachineState.EndOfGame)
</script>

<section class="panel" class:active>
    <header style:background={fill} style:color={ink}>
        <span class="name">{gameSession.getPlayerName(playerId)}</span>
        {#if !over && state.dealerId === playerId}<span class="dealer">Dealer</span>{/if}
    </header>
    <div class="body">
        <div class="score">
            <span class="value">{player.victoryPoints}</span>
            <span class="togo">{togo === 0 ? 'Winner' : `${togo} to go`}</span>
        </div>
        <div class="cheese"><CheeseTrack points={player.victoryPoints} color={fill} /></div>
    </div>
    {#if player.character}
        <div class="character"><CharacterChip character={player.character} /></div>
    {/if}
    {#if !over}
        <footer>
            <span>{player.handCount} in hand</span>
            <span>{tricks} {tricks === 1 ? 'trick' : 'tricks'} won</span>
        </footer>
    {/if}
</section>

<style>
    .panel {
        overflow: hidden;
        border: 1px solid #c4932a;
        border-radius: 10px;
        background: #fbf6e6;
        color: #2a2116;
    }

    .panel.active {
        border-color: #f6cf5b;
        outline: 2px solid #f6cf5b;
    }

    header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 4px 12px;
        font-weight: 700;
    }

    .name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 1.1rem;
    }

    .dealer {
        flex: none;
        font-size: 0.8rem;
        font-weight: 600;
    }

    .body {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px 12px 4px;
    }

    .score {
        display: flex;
        flex-direction: column;
        align-items: center;
        width: 52px;
        flex: none;
    }

    .value {
        font-size: 1.9rem;
        font-weight: 800;
        line-height: 1;
    }

    .togo {
        font-size: 0.75rem;
        white-space: nowrap;
    }

    .character {
        padding: 0 12px 4px;
    }

    .cheese {
        flex: 1;
        min-width: 0;
    }

    footer {
        display: flex;
        justify-content: space-between;
        padding: 2px 12px 7px;
        font-size: 0.8rem;
    }
</style>
