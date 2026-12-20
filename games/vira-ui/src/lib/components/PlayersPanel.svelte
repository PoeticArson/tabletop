<script lang="ts">
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import PlayerPanel from './PlayerPanel.svelte'
    import ScoreSheet from './ScoreSheet.svelte'

    const gameSession = getGameSession()
</script>

<div class="space-y-2">
    {#each gameSession.seatsFromMe as playerId (playerId)}
        <PlayerPanel {playerId} />
    {/each}
    <section class="sheet" aria-label="Score sheet">
        <ScoreSheet />
    </section>
</div>

<style>
    .sheet {
        padding: 6px 4px;
        border-radius: 10px;
        border: 1px solid #8a7346;
        background: #f4ead2;
        color: #2f2414;
        font-size: 0.85rem;
    }
</style>
