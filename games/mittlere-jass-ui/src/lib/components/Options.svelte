<script lang="ts">
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'

    const gameSession = getGameSession()
</script>

<div class="options" role="group" aria-label="Options">
    <span class="title">Options</span>
    <label title="Each suit from high to low, left to right">
        <input
            type="checkbox"
            checked={gameSession.handHighToLow}
            onchange={(event) => gameSession.setHandHighToLow(event.currentTarget.checked)}
        />
        High → Low
    </label>
    <label title="Leave each won trick on the table until the next card is led">
        <input
            type="checkbox"
            checked={gameSession.keepTricks}
            onchange={(event) => gameSession.setKeepTricks(event.currentTarget.checked)}
        />
        Don’t clear tricks
    </label>
</div>

<style>
    .options {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 4px 10px;
        padding: 4px 10px;
        border-radius: 10px;
        background: rgb(10 25 16 / 0.75);
        border: 1px solid rgb(241 231 207 / 0.3);
        color: #f1e7cf;
        font-size: 0.8rem;
    }

    .title {
        letter-spacing: 0.12em;
        text-transform: uppercase;
        opacity: 0.7;
    }

    label {
        display: flex;
        align-items: center;
        gap: 4px;
        cursor: pointer;
    }
</style>
