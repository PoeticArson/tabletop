import { expect, test, type Page } from '@playwright/test'

// Plays in the dev harness, where one person takes every seat in turn.

async function createGame(page: Page, { characters = false } = {}) {
    await page.goto('/')
    await page.locator('button', { hasText: '+' }).first().click()
    await page.getByPlaceholder('choose a name for your game').fill('Smoke')
    const names = page.getByPlaceholder('player name')
    for (const [index, name] of ['Bert', 'Cora'].entries()) {
        await names.nth(index + 1).fill(name)
    }
    await page
        .getByPlaceholder('optional reproduction seed')
        .fill('0123456789abcdef0123456789abcdef')
    if (!characters) {
        await page.locator('label', { hasText: 'Cosmic Characters' }).click()
        await expect(page.getByLabel('Cosmic Characters')).not.toBeChecked()
    }
    await page.locator('button', { hasText: 'Create Game' }).click()
    await expect(page.locator('.action-area')).toContainText(
        characters ? 'Choose' : 'Choose a card to bury'
    )
}

async function openScenario(page: Page, name: string) {
    await page.goto('/')
    await page.getByRole('button', { name: 'Scenarios' }).click()
    await page.getByText(name, { exact: true }).click()
    await expect(page.locator('.hand .card').first()).toBeVisible()
}

async function chooseFirst(page: Page) {
    await page.locator('.hand .card.selectable').first().click()
    await page.locator('.hand .card.chosen').click()
}

async function buryAll(page: Page) {
    for (let buried = 1; buried <= 3; buried++) {
        await chooseFirst(page)
        await expect(page.locator('.seat .fact', { hasText: 'Buried' })).toHaveCount(buried)
    }
    await expect(page.locator('.action-area')).toContainText('Choose a card to lead')
}

test('deals twelve cards each and shows the turned card', async ({ page }) => {
    await createGame(page)
    await expect(page.locator('.hand .slot')).toHaveCount(12)
    await expect(page.locator('.seat .backs').first().locator('> .back')).toHaveCount(12)
    await expect(page.locator('.center .turned .card')).toHaveCount(1)
    await expect(page.locator('.header .mode')).toBeVisible()
})

test('buries a card in two clicks, and Undo first takes back the pick', async ({ page }) => {
    await createGame(page)
    await page.locator('.hand .card.selectable').first().click()
    await expect(page.locator('.hand .card.chosen')).toHaveCount(1)
    await page.locator('.header .undo').click()
    await expect(page.locator('.hand .card.chosen')).toHaveCount(0)
    await buryAll(page)
    await expect(page.locator('.hand .slot')).toHaveCount(11)
    await expect(page.locator('.center .turned')).toHaveCount(0)
})

test('plays a card in two clicks, takes it back and plays it again', async ({ page }) => {
    await createGame(page)
    await buryAll(page)
    await chooseFirst(page)
    await expect(page.locator('.trick .card')).toHaveCount(1)
    await page.locator('.header .undo').click()
    await expect(page.locator('.trick .card')).toHaveCount(0)
    await page.locator('.header .redo').click()
    await expect(page.locator('.trick .card')).toHaveCount(1)
})

test('plays at once under One click', async ({ page }) => {
    await createGame(page)
    await buryAll(page)
    await page.getByRole('button', { name: 'Settings' }).click()
    await page.getByLabel('One click').check()
    await page.keyboard.press('Escape')
    await page.locator('.hand .card.selectable').first().click()
    await expect(page.locator('.trick .card')).toHaveCount(1)
})

const Endings = [
    { scenario: 'High and low next', says: 'had the most and' },
    { scenario: 'Bust next', says: 'went bust with' },
    { scenario: 'Level scores next', says: 'were level, so' },
    { scenario: 'Match next', says: 'won every trick' },
    { scenario: 'Falls back next', says: 'fell back to 5' },
    { scenario: 'Play again next', says: 'the hand is dealt again' },
    { scenario: 'Chaos next', says: 'Chaos gave both points' },
    { scenario: 'Game won next', says: 'Victory points' }
]

for (const { scenario, says } of Endings) {
    test(`explains how the hand paid: ${scenario}`, async ({ page }) => {
        await openScenario(page, scenario)
        await chooseFirst(page)
        await expect(page.locator('.hand-summary')).toContainText(says, { timeout: 20_000 })
    })
}

test('opens an earlier hand from the history', async ({ page }) => {
    await openScenario(page, 'Mid hand')
    await page.getByText('History', { exact: true }).click()
    await page.locator('.history button').first().click()
    await expect(page.locator('dialog[open] .summary')).toContainText('Hand 3')
})

test('centers the trick on a phone’s table', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await openScenario(page, 'Mid hand')
    const centerOf = async (selector: string) => {
        const box = await page.locator(selector).boundingBox()
        return box ? box.x + box.width / 2 : Number.NaN
    }
    const table = await centerOf('.table[data-drop-zone]')
    expect(Math.abs((await centerOf('.center')) - table)).toBeLessThan(1)
})

const choice = (page: Page, name: string | RegExp) =>
    page.locator('.action-area').getByRole('button', { name })
const terms = (page: Page) => page.locator('.table ul.terms')

test('trades whole hands with a player who agrees', async ({ page }) => {
    await openScenario(page, 'Trader decides')
    await choice(page, /^Offer/)
        .first()
        .click()
    await expect(page.locator('.action-area')).toContainText('offers to swap whole hands with you')
    await choice(page, 'Swap hands').click()
    await expect(page.locator('.action-area')).toContainText('swapped hands')
})

test('stops asking the Trader for the rest of the hand', async ({ page }) => {
    await openScenario(page, 'Trader between tricks')
    await choice(page, 'Don’t ask again this hand').click()
    await expect(page.locator('.action-area')).toContainText('Choose a card to lead')
})

test('turns another card for the Trumphator', async ({ page }) => {
    await openScenario(page, 'Trumphator decides')
    await expect(page.locator('.center .turned .back')).toHaveCount(2)
    await choice(page, 'Turn another card').click()
    await expect(page.locator('.action-area')).toContainText('turned')
    await expect(page.locator('.center .turned .back')).toHaveCount(0)
})

test('has the dealer pick up the face-down cards when trumps stay', async ({ page }) => {
    await openScenario(page, 'Trumphator decides')
    await choice(page, /^Keep/).click()
    await expect(page.locator('.center .turned .back')).toHaveCount(0)
})

test('shows a Trumphator who dealt the third card', async ({ page }) => {
    await openScenario(page, 'Trumphator who dealt decides')
    await expect(page.locator('.hand .slot')).toHaveCount(10)
    await choice(page, 'Look at the third card').click()
    await expect(page.locator('.hand .slot')).toHaveCount(11)
    await expect(choice(page, 'Look at the third card')).toHaveCount(0)
})

test('steals the turned card for a card chosen from the hand', async ({ page }) => {
    await openScenario(page, 'Thief decides')
    await chooseFirst(page)
    await expect(page.locator('.action-area')).toContainText('stole')
})

test('has the Thief’s own turned card stolen', async ({ page }) => {
    await openScenario(page, 'Thief who dealt decides')
    await choice(page, /^Take/).click()
    await expect(page.locator('.action-area')).toContainText('had to give')
})

test('declares a Hot Potato', async ({ page }) => {
    await openScenario(page, 'Hot potato decides')
    await choice(page, 'Declare Hot Potato').click()
    await expect(terms(page)).toContainText('Hot Potato')
})

test('sets the Speed Trap, and Undo first drops the draft', async ({ page }) => {
    await openScenario(page, 'Speed trap decides')
    await page.getByLabel('Lower').click()
    await expect(choice(page, 'Bust at 99')).toBeVisible()
    await page.locator('.header .undo').click()
    await expect(choice(page, 'Bust at 100')).toBeVisible()
    await page.getByLabel('Bust score').fill('85')
    await choice(page, 'Bust at 85').click()
    await expect(terms(page)).toContainText('Bust at 85')
})

test('declares a jackpot', async ({ page }) => {
    await openScenario(page, 'Jackpot decides')
    await choice(page, /^Jackpot with/)
        .first()
        .click()
    await expect(terms(page)).toContainText('Jackpot')
})

test('wishes for a card from the pack', async ({ page }) => {
    await openScenario(page, 'Wishbone decides')
    await expect(choice(page, /^Wish for/)).toBeDisabled()
    await page.locator('.pack .card.selectable').first().click()
    await choice(page, /^Wish for/).click()
    await expect(page.locator('.action-area')).toContainText('and got it from')
})

const PowerEndings = [
    { scenario: 'Hot potato taken next', says: 'took the Hot Potato and lost the hand' },
    { scenario: 'Hot potato taken next', says: 'so the hand ended there' },
    { scenario: 'Prediction met next', says: 'scored exactly the' },
    { scenario: 'Guggitaler hand ends next', says: 'Guggitaler' },
    { scenario: 'Black friday hand ends next', says: 'Victory points' },
    { scenario: 'Speed trap bust next', says: 'the limit was 80' },
    { scenario: 'Jackpot hand ends next', says: 'Jackpot' }
]

for (const { scenario, says } of PowerEndings) {
    test(`explains how the hand paid: ${scenario} (${says})`, async ({ page }) => {
        await openScenario(page, scenario)
        await chooseFirst(page)
        await expect(page.locator('.hand-summary')).toContainText(says, { timeout: 20_000 })
    })
}

test('hands the jackpot to whoever takes the card that wins it', async ({ page }) => {
    await openScenario(page, 'Jackpot won next')
    await chooseFirst(page)
    await expect(terms(page)).toContainText('won by', { timeout: 20_000 })
})

test('buries and leads at random for the Laser', async ({ page }) => {
    await openScenario(page, 'Laser decides')
    await choice(page, 'Fire the Laser').click()
    await expect(page.locator('.action-area')).toContainText('fired the Laser')
    await expect(page.locator('.seat .fact', { hasText: 'Buried' }).first()).toBeVisible()
})

test('settles the lead for the Seer before burying', async ({ page }) => {
    await openScenario(page, 'Lead for the seer')
    await expect(page.locator('.action-area')).toContainText('Choose the card you will lead first')
    await chooseFirst(page)
    await expect(page.locator('.action-area')).toContainText('will lead')
    await expect(page.locator('.action-area')).toContainText('Choose a card to bury')
})

test('shows the Seer the buried cards and the lead', async ({ page }) => {
    await openScenario(page, 'Seer buries')
    await expect(page.locator('.action-area')).toContainText(/buried.*will lead/)
    await expect(page.locator('.seat .facts .place .card')).toHaveCount(2)
})

test('robs a grave with a card chosen from the hand', async ({ page }) => {
    await openScenario(page, 'Grave robber decides')
    await expect(choice(page, /^Rob /).first()).toBeDisabled()
    await page.locator('.hand .card.selectable').first().click()
    await choice(page, /^Rob /).first().click()
    await expect(page.locator('.action-area')).toContainText('buried card')
})

test('gives the Tea Party a card from both others', async ({ page }) => {
    await openScenario(page, 'Tea party gets cards')
    await chooseFirst(page)
    await expect(page.getByText('10 in hand')).toHaveCount(1)
    await expect(page.locator('.hand .slot')).toHaveCount(11)
    await chooseFirst(page)
    await expect(choice(page, 'Give the cards')).toBeDisabled()
})

test('gives each of the others a card at the Tea Party', async ({ page }) => {
    await openScenario(page, 'Tea party gives cards')
    await expect(page.locator('.hand .slot')).toHaveCount(13)
    await expect(page.locator('.action-area')).toContainText(/gave you.*gave you/)
    const cards = page.locator('.hand .card.selectable')
    await cards.nth(0).click()
    await cards.nth(1).click()
    await expect(page.locator('.hand .card.chosen')).toHaveCount(2)
    await page.locator('.header .undo').click()
    await expect(page.locator('.hand .card.chosen')).toHaveCount(1)
    await cards.nth(1).click()
    await choice(page, 'Give the cards').click()
    await expect(page.locator('.hand .slot')).toHaveCount(11)
})

test('announces a score', async ({ page }) => {
    await openScenario(page, 'Predictor decides')
    await page.getByLabel('Announced score').fill('40')
    await choice(page, 'Announce 40').click()
    await expect(terms(page)).toContainText('announced 40')
})

test('revalues a card from the pack', async ({ page }) => {
    await openScenario(page, 'Revaluator decides')
    await expect(choice(page, 'Lowest')).toBeDisabled()
    await page.locator('.pack .card.selectable').first().click()
    await choice(page, 'Lowest').click()
    await expect(terms(page)).toContainText('lowest of its suit')
})

test('declares Guggitaler', async ({ page }) => {
    await openScenario(page, 'Guggitaler decides')
    await choice(page, 'Declare Guggitaler').click()
    await expect(terms(page)).toContainText('Guggitaler')
})

test('sets the direction, and reverses it between tricks', async ({ page }) => {
    await openScenario(page, 'Compass decides')
    await choice(page, /Counterclockwise/).click()
    await expect(terms(page)).toContainText('Counterclockwise')
    await openScenario(page, 'Compass between tricks')
    await choice(page, /Reverse the play/).click()
    await expect(terms(page)).toContainText('↻ Clockwise')
})

test('devalues a suit on Black Friday', async ({ page }) => {
    await openScenario(page, 'Black friday decides')
    await choice(page, 'Stars').click()
    await expect(terms(page)).toContainText('points on')
})

test('gives each player of a new game a character', async ({ page }) => {
    await createGame(page, { characters: true })
    await expect(page.locator('.seat .chip[aria-haspopup]')).toHaveCount(3)
})

test('opens a character’s card and power', async ({ page }) => {
    await openScenario(page, 'Hot potato decides')
    await page.locator('.seat .chip', { hasText: 'Hot Potato' }).click()
    await expect(page.getByRole('dialog', { name: 'Hot Potato' })).toContainText(
        'whoever takes the Jack of Ravens'
    )
})
