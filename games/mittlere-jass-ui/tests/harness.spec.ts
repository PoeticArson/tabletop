import { expect, test, type Page } from '@playwright/test'

// Plays the opening of a hand in the dev harness, where one person takes every seat in turn.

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
    await expect(page.locator('.action-area')).toContainText('Play a card')
}

test('deals twelve cards to each player, with no trumps yet', async ({ page }) => {
    await createGame(page)
    await expect(page.locator('.hand .slot')).toHaveCount(12)
    await expect(page.locator('.seat .backs').first().locator('> .back')).toHaveCount(12)
    await expect(page.locator('.header')).toContainText('No trumps yet')
})

test('plays a card with two clicks and passes the turn', async ({ page }) => {
    await createGame(page)
    const card = page.locator('.hand .card.selectable').first()
    await card.click()
    await expect(card).toHaveClass(/chosen/)
    await card.click()
    await expect(page.locator('.trick .card')).toHaveCount(1)
    await expect(page.locator('.hand .slot')).toHaveCount(12)
    await expect(page.locator('.header .undo')).toBeVisible()
})

test('lets the keyboard reach a hand card that cannot be played', async ({ page }) => {
    await createGame(page)
    await page.locator('.hand .card.selectable').first().click()
    await page.locator('.hand .card.chosen').click()
    const card = page.locator('.hand .card[aria-disabled="true"]').first()
    await expect(async () => {
        await card.focus()
        await expect(card).toBeFocused({ timeout: 500 })
    }).toPass()
})

test('centres the trick on a phone’s table', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await createGame(page)
    const centreOf = async (selector: string) => {
        const box = await page.locator(selector).boundingBox()
        expect(box).not.toBeNull()
        return box ? box.x + box.width / 2 : 0
    }
    const table = await centreOf('.table[data-drop-zone]')
    expect(Math.abs((await centreOf('.center')) - table)).toBeLessThan(1)
})

test('switches the cards between Swiss and French suits', async ({ page }) => {
    await createGame(page)
    const first = page.locator('.hand .card').first()
    await expect(first).toHaveAttribute('aria-label', /acorns|shields|roses|bells/)
    await page.getByLabel('French').check()
    await expect(first).toHaveAttribute('aria-label', /clubs|spades|hearts|diamonds/)
})

test('shows the rules reminder from the header', async ({ page }) => {
    await createGame(page)
    await page.getByRole('button', { name: 'Rules reminder' }).click()
    await expect(page.locator('#mittlere-jass-rules')).toBeVisible()
    await expect(page.locator('#mittlere-jass-rules')).toContainText('Scoring a hand')
    await page.keyboard.press('Escape')
    await page.mouse.move(5, 500)
    await expect(page.locator('#mittlere-jass-rules')).toBeHidden()
})
