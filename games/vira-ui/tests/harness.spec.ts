import { expect, test, type Page } from '@playwright/test'

// Plays through a hand in the dev harness, where one person takes every seat in turn.

async function createGame(page: Page) {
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
    await page.locator('button', { hasText: 'Create Game' }).click()
    await expect(page.locator('.action-area')).toContainText('open the bidding')
}

const area = (page: Page) => page.locator('.action-area')

function begarInPreference(page: Page) {
    return page.locator('.bid-table tr', { hasText: 'Begär' }).locator('button.bid').nth(2)
}

// Bert bids begär in Preference and both others pass.
async function winBegar(page: Page) {
    await begarInPreference(page).click()
    await area(page).locator('button', { hasText: 'Bid Begär in Preference' }).click()
    for (let pass = 0; pass < 2; pass++) {
        const button = area(page).locator('button', { hasText: /^Pass$/ })
        await expect(button).toBeVisible()
        await button.click()
    }
    await expect(area(page)).toContainText('draw as many from the stock')
}

test('deals thirteen cards each, and Forehand opens the bidding on the bid table', async ({
    page
}) => {
    await createGame(page)
    await expect(page.locator('.hand .slot')).toHaveCount(13)
    await expect(page.locator('.header')).toContainText('Bidding')
    // Every bid on the table, tringel 9 included: all 40 contracts, 20 of them in three colours.
    await expect(page.locator('.bid-table button.bid')).toHaveCount(80)
    await expect(area(page).locator('button', { hasText: /^Pass$/ })).toHaveCount(0)
})

test('picks a bid, then confirms it; Undo takes back the pick first', async ({ page }) => {
    await createGame(page)
    await begarInPreference(page).click()
    await expect(begarInPreference(page)).toHaveClass(/picked/)
    await page.locator('.header .undo').click()
    await expect(page.locator('.bid-table button.picked')).toHaveCount(0)
    await begarInPreference(page).click()
    await begarInPreference(page).click()
    await expect(page.locator('.bid-table .pawn')).toHaveCount(1)
    await expect(area(page).locator('button', { hasText: /^Pass$/ })).toBeVisible()
})

test('exchanges marked cards, then the declarer chooses to play or surrender', async ({ page }) => {
    await createGame(page)
    await winBegar(page)
    await expect(area(page).locator('button', { hasText: 'Keep my hand' })).toBeVisible()
    for (let index = 0; index < 2; index++) {
        await page.locator('.hand .card.selectable:not(.marked)').first().click()
    }
    await area(page).locator('button', { hasText: 'Exchange 2 cards' }).click()
    await expect(area(page)).toContainText('Surrendering pays')
    await expect(area(page).locator('button', { hasText: 'Exchange again' })).toBeDisabled()
    await expect(page.locator('.strip')).toContainText('11')
})

test('a surrender ends the hand and shows its summary with the unused stock', async ({ page }) => {
    await createGame(page)
    await winBegar(page)
    await area(page).locator('button', { hasText: 'Keep my hand' }).click()
    await area(page).locator('button', { hasText: 'Surrender' }).click()
    const summary = page.locator('.summary')
    await expect(summary).toContainText('Surrendered')
    await expect(summary.locator('.stock .card')).toHaveCount(13)
    await expect(page.locator('.header')).toContainText('Hand 2/9')
    // A wheel over a summary with nothing to scroll zooms the table, as it does anywhere else.
    const box = await summary.boundingBox()
    const width = async () => (await page.locator('.table').boundingBox())?.width ?? 0
    const before = await width()
    await page.mouse.move((box?.x ?? 0) + 40, (box?.y ?? 0) + 40)
    await page.mouse.wheel(0, -100)
    await expect.poll(width).toBeGreaterThan(before)
    await summary.locator('.close').click()
    await expect(summary).toHaveCount(0)
})

test('plays a card with two clicks after the opponents keep their hands', async ({ page }) => {
    await createGame(page)
    await winBegar(page)
    await area(page).locator('button', { hasText: 'Keep my hand' }).click()
    await area(page)
        .locator('button', { hasText: /^Play$/ })
        .click()
    for (const opponent of ['Cora', 'Developer']) {
        await expect(page.locator('.panel.active .player')).toHaveText(opponent)
        await area(page).locator('button', { hasText: 'Keep my hand' }).click()
    }
    await expect(area(page)).toContainText('Play a card')
    const card = page.locator('.hand .card.selectable').first()
    await card.click()
    await card.click()
    await expect(page.locator('.trick .card')).toHaveCount(1)
    await expect(page.locator('.panel.active .player')).toHaveText('Cora')
})

test('shows a player their own discards only until play starts, and nobody else ever', async ({
    page
}) => {
    await createGame(page)
    await winBegar(page)
    for (let index = 0; index < 2; index++) {
        await page.locator('.hand .card.selectable:not(.marked)').first().click()
    }
    await area(page).locator('button', { hasText: 'Exchange 2 cards' }).click()
    const discards = page.locator('[aria-label="Your discards"] .card')
    await expect(discards).toHaveCount(2)
    await page.locator('button', { hasText: 'History' }).first().click()
    const exchange = page.locator('.history .entry', { hasText: 'Bert exchanged' })
    await expect(exchange.locator('.card')).toHaveCount(4)

    await area(page)
        .locator('button', { hasText: /^Play$/ })
        .click()
    await expect(page.locator('.me .plate .name')).toHaveText('Cora')
    await expect(discards).toHaveCount(0)
    await expect(exchange).toContainText('Bert exchanged 2 cards')
    await expect(exchange.locator('.card')).toHaveCount(0)

    await area(page).locator('button', { hasText: 'Keep my hand' }).click()
    await expect(page.locator('.me .plate .name')).toHaveText('Developer')
    await area(page).locator('button', { hasText: 'Keep my hand' }).click()
    await expect(area(page)).toContainText('Play a card')
    await expect(page.locator('.me .plate .name')).toHaveText('Bert')
    await expect(discards).toHaveCount(0)
    await expect(exchange.locator('.card')).toHaveCount(0)
})

async function openScenario(page: Page, name: string) {
    await page.goto('/')
    await page.locator('button', { hasText: 'Scenarios' }).click()
    await page
        .locator('li', { hasText: new RegExp(`^\\s*${name}`) })
        .first()
        .click()
}

test('tells a player ahead of the high bidder that they may hold, and the next one not', async ({
    page
}) => {
    await openScenario(page, 'Holding a bid')
    await expect(area(page)).toContainText('Björn bid 7-spel. You may hold it')
    const sevenSpel = page.locator('.bid-table tr', { hasText: '7-spel' }).first()
    await sevenSpel.locator('button.bid.hold').click()
    await area(page).locator('button', { hasText: 'Bid 7-spel' }).click()
    await expect(area(page)).toContainText('Anna bid 7-spel. Choose a higher bid')
    await expect(area(page)).not.toContainText('hold')
})

test('slides the pawn to a higher bid and leaves it standing on that cell', async ({ page }) => {
    await openScenario(page, 'Holding a bid')
    const nine = page.locator('.bid-table tr', { hasText: '9-spel' }).first()
    await nine.locator('button.bid').nth(2).click()
    await area(page).locator('button', { hasText: 'Bid 9-spel in Preference' }).click()
    await expect(nine.locator('td.high .pawn')).toHaveCount(1)
    await expect(page.locator('.bid-table .pawn')).toHaveCount(1)
    await expect(page.locator('.bid-table .pawn')).not.toHaveAttribute('style', /transform/)
})

test('an exchange flies the discards beside the hand and settles a full hand', async ({ page }) => {
    await openScenario(page, 'Declarers exchange')
    const slots = page.locator('.hand .slot')
    for (const index of [9, 10, 11, 12]) {
        await slots.nth(index).click()
    }
    await area(page).locator('button', { hasText: 'Exchange 4 cards' }).click()
    await expect(area(page)).toContainText('Exchange again')
    await expect(page.locator('.flights .flying')).toHaveCount(0)
    await expect(slots).toHaveCount(13)
    await expect(page.locator('[aria-label="Your discards"] .card')).toHaveCount(4)
    const hidden = await slots.evaluateAll(
        (elements) => elements.filter((element) => getComputedStyle(element).opacity !== '1').length
    )
    expect(hidden).toBe(0)
})

test('lets the declarer of a solo upgrade it on the bid table', async ({ page }) => {
    await openScenario(page, 'Upgrading a solo')
    await expect(area(page)).toContainText('You won the auction with Solo 7')
    const eight = page.locator('.bid-table tr', { hasText: 'Solo 8' }).first()
    await eight.locator('button.bid').nth(2).click()
    await area(page).locator('button', { hasText: 'Upgrade to Solo 8 in Preference' }).click()
    // In Preference the game names hearts, and the bid table gives way.
    await expect(area(page)).toContainText('Play Solo 8 in Preference, hearts trumps')
    await expect(page.locator('.bid-table')).toHaveCount(0)
})

test('names trumps among the turned cards, and draws them first', async ({ page }) => {
    await openScenario(page, 'Vingel')
    await expect(area(page)).toContainText('Name trumps from the cards turned up for Vingel 6')
    // They lie face up in the middle of the table, where the tricks will be played.
    const turned = page.locator('.center [aria-label="Turned up for trumps"]')
    await expect(turned.locator('.turned-card')).toHaveCount(2)
    // Left to right: the common suit, then hearts, which are Preference.
    await expect(area(page).locator('button.suit')).toHaveText([/Spades/, /Hearts/])
    await area(page).locator('button', { hasText: 'Spades' }).click()
    const slots = page.locator('.hand .slot')
    await slots.nth(12).click({ position: { x: 6, y: 30 } })
    const exchange = area(page).locator('button', { hasText: /Exchange|Keep/ })
    await expect(exchange).toBeDisabled()
    await slots.nth(11).click({ position: { x: 6, y: 30 } })
    await area(page).locator('button', { hasText: 'Exchange 2 cards' }).click()
    await expect(area(page)).toContainText('Play Vingel 6, spades trumps')
    await expect(page.locator('[aria-label="Turned up for trumps"]')).toHaveCount(0)
    await expect(page.locator('.hand [data-card="spades-K"]')).toHaveCount(1)
    await expect(page.locator('.hand [data-card="hearts-9"]')).toHaveCount(1)
})

test('turns again for new trumps after the first exchange', async ({ page }) => {
    await openScenario(page, 'Turning again')
    await expect(area(page)).toContainText('Or turn again, with no pinnar to pay')
    await area(page).locator('button', { hasText: 'Turn again' }).click()
    await expect(page.locator('.center [aria-label="Turned up for trumps"]')).toHaveCount(1)
    await expect(area(page)).toContainText('Choose at least 1 card')
})

test('makes a köpmisär declarer discard one more before the opponents buy', async ({ page }) => {
    await openScenario(page, 'Kopmisar')
    await expect(area(page)).toContainText('click 3 cards in your hand to discard')
    await area(page).locator('button', { hasText: 'Play' }).click()
    await expect(area(page)).toContainText('Choose 1 card to discard, and play the misär with 12')
    await page
        .locator('.hand .slot')
        .nth(12)
        .click({ position: { x: 6, y: 30 } })
    await area(page).locator('button', { hasText: 'Discard 1 card' }).click()
    // The harness moves to Björn, who buys from what is left.
    await expect(area(page)).toContainText('Choose up to 10 cards to discard')
})

test('lets a köpmisär declarer buy exactly the same number again', async ({ page }) => {
    await openScenario(page, 'Kopmisar')
    const again = area(page).locator('button', { hasText: 'Exchange again' })
    await expect(again).toHaveText('Exchange again: 0 of 3 chosen')
    await expect(again).toBeDisabled()
    const slots = page.locator('.hand .slot')
    for (const index of [0, 1, 2]) {
        await slots.nth(index).click({ position: { x: 6, y: 30 } })
    }
    await expect(again).toHaveText('Exchange again: 3 cards')
    // A fourth card cannot be chosen.
    await slots.nth(3).click({ position: { x: 6, y: 30 } })
    await expect(again).toHaveText('Exchange again: 3 cards')
    await again.click()
    await expect(area(page)).toContainText('Play Köpmisär 3, or surrender?')
    await expect(area(page).locator('button', { hasText: 'Exchange again' })).toHaveCount(0)
    await expect(page.locator('.stock .count')).toHaveText('7')
})

test('shows the stakes of the contract being played', async ({ page }) => {
    await openScenario(page, 'Early end')
    const stakes = page.locator('.stakes')
    await expect(stakes).toContainText('7-spel: take 7 tricks or more')
    await expect(stakes).toContainText('1 pinne each (Preference trumps)')
    await expect(stakes).toContainText('Pool: won +1 bet, lost −1 bet, codille −2 betar')
})

test('summarises a contract when its name on the bid table is hovered', async ({ page }) => {
    await createGame(page)
    await expect(page.locator('.bid-table th.name', { hasText: 'Vingel 7' })).toHaveAttribute(
        'title',
        /^Vingel 7: the top 2 cards of the stock are turned face up/
    )
})

test('says who dealt the first hand at the foot of the history', async ({ page }) => {
    await openScenario(page, 'Holding a bid')
    await page.locator('button', { hasText: 'History' }).first().click()
    await expect(page.locator('.history li').last()).toContainText(
        /Cecilia dealt hand 1\. 2.? was turned: hearts are Preference/
    )
})
