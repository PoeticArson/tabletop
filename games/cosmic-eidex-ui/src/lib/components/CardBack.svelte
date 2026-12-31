<div class="back" aria-label="Face-down card">
    <div class="face"></div>
</div>

<style>
    /* A flat pattern of crossing stripes: one gradient on one card, nothing drawn offscreen
       (docs/phone-rendering.md). Its edge is a flat shape behind the face, as on the faces. */
    .back {
        position: relative;
        width: var(--card-w, 80px);
        height: calc(var(--card-w, 80px) * 1.556);
    }

    .back::before {
        content: '';
        position: absolute;
        inset: 1px 0 -1px;
        border-radius: calc(var(--card-w, 80px) * 0.075);
        background: rgb(0 0 0 / 0.45);
    }

    .face {
        position: relative;
        width: 100%;
        height: 100%;
        box-sizing: border-box;
        border-radius: calc(var(--card-w, 80px) * 0.075);
        border: calc(var(--card-w, 80px) * 0.06) solid #f7f3ec;
        background:
            repeating-linear-gradient(45deg, #31497f 0 4px, #263a68 4px 8px),
            #31497f;
        outline: 1px solid #b9ae95;
        outline-offset: -1px;
    }
</style>
