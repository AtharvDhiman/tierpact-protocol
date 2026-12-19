import { test, expect, type Page } from '@playwright/test'
import { existsSync, readFileSync } from 'node:fs'
import { parseManifest, type Round } from '../../packages/sdk/evidence'
const local = 'http://127.0.0.1:4197'
const btn = (p: Page, name: string) => p.getByRole('button', { name, exact: true })

// Local UI checks remain offline when a live deployment ships with the build.
// A page-specific route can override the missing-manifest fixture to test RPC failure.
test.beforeEach(async ({ context, baseURL }) => {
  await context.route(
    (url) => /^https?:$/.test(url.protocol) && url.origin !== baseURL && url.origin !== local,
    (route) => {
      expect.soft(new URL(route.request().url()).origin, 'Unexpected external request').toBe(baseURL)
      return route.abort('internetdisconnected')
    },
  )
  await context.route('**/deployments/97.json', (route) => route.fulfill({ json: null }))
})

test('production assets match the current deployment manifest or omit it for local builds', async ({
  request,
}) => {
  const path = 'deployments/97.json'
  expect(existsSync('dist/' + path)).toBe(existsSync(path))
  if (!existsSync(path)) return
  // APIRequestContext bypasses browser mocks and fetches the actual preview bytes.
  const response = await request.get('/' + path, { maxRedirects: 0 })
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('application/json')
  expect(await response.body()).toEqual(readFileSync(path))
  expect(parseManifest(await response.json()).chainId).toBe(97)
})

async function layout(p: Page) {
  expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}
test('flagged origin stays wallet-free and links to the complete static report', async ({
  page: p, baseURL,
}) => {
  // Serve only the local build under the affected hostname. Never contact the live site or a wallet.
  const site = 'https://tierpact-protocol.vercel.app'
  await p.route(site + '/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/deployments/97.json') return route.fulfill({ json: null })
    await route.fulfill({ response: await p.request.get(baseURL + path, { maxRedirects: 0 }) })
  })
  await p.addInitScript(() => {
    Object.defineProperty(window, 'ethereum', {
      get() {
        sessionStorage.setItem('wallet-access', 'unexpected')
        return undefined
      },
    })
  })
  await p.setViewportSize({ width: 360, height: 800 })
  await p.goto(site + '/')
  await expect(p.getByRole('link', { name: 'Wallet paused' })).toBeVisible()
  await layout(p)
  await p.goto(site + '/rounds')
  await expect(p.getByText(/MetaMask flagged this site/)).toBeVisible()
  await expect(p.getByRole('button', { name: /connect.*wallet/i })).toHaveCount(0)
  await expect(p.getByText(/No BSC testnet manifest/)).toBeVisible()
  await layout(p)
  await p.getByRole('link', { name: 'Test report', exact: true }).click()
  await expect(p.getByRole('heading', { name: 'MetaMask round 2' })).toBeVisible()
  await expect(p.locator('script')).toHaveCount(0)
  await expect(p.locator('a[href^="https://testnet.bscscan.com/tx/"]')).toHaveCount(11)
  await expect(p.getByText('0.0007475099 tBNB')).toBeVisible()
  expect(await p.evaluate(() => sessionStorage.getItem('wallet-access'))).toBeNull()
  await layout(p)
})
function monitor(p: Page) {
  const issues: string[] = []
  p.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text().slice(0, 90))
  })
  p.on('pageerror', (e) => issues.push(e.name))
  p.on('requestfailed', (q) => issues.push(new URL(q.url()).pathname))
  return issues
}
test('landing menu and example cards work with reduced motion and no video', async ({ page: p }) => {
  const clips: string[] = []
  p.on('request', (request) => {
    if (request.url().endsWith('.mp4')) clips.push(request.url())
  })
  await p.setViewportSize({ width: 390, height: 844 })
  await p.goto('/')
  const canvas = p.locator('.fh-hand canvas')
  await expect(canvas).toHaveAttribute('data-pose', 'still')
  await btn(p, 'Open menu').click()
  await expect(p.locator('#fh-nav').getByRole('link', { name: 'My orders' })).toBeVisible()
  await p.keyboard.press('Escape')
  await expect(btn(p, 'Open menu')).toBeFocused()
  await btn(p, 'How it works').click()
  await expect(p.locator('#about')).toBeFocused()
  await expect(p.locator('.fh-about-stats dd [aria-hidden]')).toHaveText(['3', '100', '20%'])
  for (const [size, price] of [
    [100, '8'],
    [99, '10'],
  ] as const) {
    await btn(p, 'Explore the ' + size + '-credit scenario at ' + price + ' tpUSD per credit').click()
    await expect(p.locator('#lab')).toBeFocused()
    await expect(p.getByTestId('price')).toHaveText(price)
    await expect(p.getByTestId('requested')).toHaveText(String(size))
  }
  await layout(p)
  expect(clips).toEqual([])
})
test('mobile proof guide opens without a wallet or RPC and preserves public receipt links', async ({
  page: p,
}) => {
  const manifests: string[] = []
  p.on('request', (r) => {
    if (r.url().endsWith('/deployments/97.json')) manifests.push(r.url())
  })
  await p.addInitScript(() => {
    Object.assign(window, {
      ethereum: {
        request: async ({ method }: { method: string }) => {
          sessionStorage.setItem('wallet-request', method)
          throw Error('The proof guide should not request a wallet')
        },
      },
    })
  })
  await p.setViewportSize({ width: 360, height: 800 })
  await p.goto('/')
  await p.getByRole('link', { name: 'Explore the proof', exact: true }).click()
  await expect(p).toHaveURL('/verify/guide')
  const evidence = p.getByRole('region', { name: 'Public testnet evidence' })
  await expect(evidence).toBeVisible()
  await expect(evidence.locator('a[href="/testing.html"]')).toBeVisible()
  const report = 'evidence/bsc-verified.json'
  if (existsSync('deployments/97.json') && existsSync(report)) {
    const { rounds } = parseManifest(JSON.parse(readFileSync('deployments/97.json', 'utf8')))
    const verified: { rounds: Round[] } = JSON.parse(readFileSync(report, 'utf8'))
    for (const id of [0, 1]) {
      await expect(evidence.locator('a[href="/verify/' + id + '"]')).toBeVisible()
      const round = verified.rounds.find((r) => r.id === id)
      const hash = round?.records.find((r) => r.action === 'TierVerified')?.hash
      expect(rounds.find((r) => r.id === id)?.txs).toContain(hash)
      await expect(evidence.locator('a[href="https://testnet.bscscan.com/tx/' + hash + '"]')).toBeVisible()
    }
  } else {
    await expect(evidence.locator('a[href^="https://testnet.bscscan.com/tx/"]')).toHaveCount(0)
  }
  await layout(p)
  await p.reload()
  await expect(evidence).toBeVisible()
  await btn(p, 'Buyer C').click()
  await btn(p, '100 credits').click()
  await layout(p)
  expect(manifests).toEqual([])
  expect(await p.evaluate(() => sessionStorage.getItem('wallet-request'))).toBeNull()
})
test('guide renders only the selected role’s fields across settlement outcomes', async ({ page: p }) => {
  const issues = monitor(p)
  await p.goto('/verify/guide')
  const fields = p.getByRole('region', { name: 'Visible fields' })
  const view = (name: string) =>
    p.getByRole('group', { name: 'View as' }).getByRole('button', { name, exact: true })
  const example = (name: string) =>
    p.getByRole('group', { name: 'Example round' }).getByRole('button', { name, exact: true })
  const refund = fields.getByText('Refund', { exact: true })
  const proceeds = fields.getByText('Proceeds', { exact: true })
  await expect(view('Public')).toHaveAttribute('aria-pressed', 'true')
  await expect(example('99 credits')).toHaveAttribute('aria-pressed', 'true')
  await expect(fields).toContainText('10 tpUSD')
  await expect(refund).toHaveCount(0)
  await expect(proceeds).toHaveCount(0)
  await view('Buyer C').press('Enter')
  await expect(refund).toBeVisible()
  await expect(fields).toContainText('192 tpUSD')
  await expect(proceeds).toHaveCount(0)
  await example('100 credits').click()
  await expect(view('Buyer C')).toHaveAttribute('aria-pressed', 'true')
  await expect(fields).toContainText('8 tpUSD')
  await expect(fields).not.toContainText('192 tpUSD')
  await view('Buyer B').click()
  await expect(fields).toContainText('70 tpUSD')
  await view('Buyer A').click()
  await expect(fields).toContainText('80 tpUSD')
  await expect(fields).not.toContainText('70 tpUSD')
  await view('Seller').click()
  await expect(proceeds).toBeVisible()
  await expect(fields).toContainText('800 tpUSD')
  await expect(refund).toHaveCount(0)
  await expect(fields).not.toContainText('80 tpUSD')
  await example('No sale').click()
  await view('Buyer A').click()
  await expect(fields).toContainText('No sale')
  await expect(fields).toContainText('400 tpUSD')
  await expect(proceeds).toHaveCount(0)
  await view('Public').click()
  await expect(refund).toHaveCount(0)
  await expect(fields).not.toContainText('400 tpUSD')
  expect(issues).toEqual([])
})
test('seller comparison separates a volume gain from a loss after delivery costs', async ({ page: p }) => {
  await p.goto('/verify/guide')
  await btn(p, 'See testnet proof').click()
  await expect(p.getByRole('heading', { name: 'Check the public record' })).toBeFocused()
  const comparison = p.getByRole('region', { name: 'Buyer and seller comparison' })
  await expect(comparison.locator('dd')).toHaveText(['75 → 100', '−150 tpUSD', '+200 tpUSD', '+50 tpUSD'])
  await comparison.locator('summary').press('Enter')
  const cost = comparison.getByRole('slider')
  const margin = comparison.locator('output')
  await expect(margin).toContainText('+25 tpUSD')
  for (let step = 0; step < 5; step++) await cost.press('ArrowRight')
  await expect(margin).toContainText('overhead 0 tpUSD')
  await cost.press('End')
  await expect(margin).toContainText('-50 tpUSD')
  await cost.press('Home')
  await expect(margin).toContainText('+50 tpUSD')
})
test('no-sale preset returns every deposit until the 60-credit tier is reached', async ({ page: p }) => {
  await p.setViewportSize({ width: 360, height: 800 })
  await p.goto('/')
  const noSale = p.getByRole('group', { name: 'Scenario presets' }).getByRole('button', { name: 'No sale' })
  await noSale.click()
  await expect(noSale).toHaveAttribute('aria-pressed', 'true')
  await expect(p.getByTestId('price')).toHaveText('No deal')
  await expect(p.getByTestId('requested')).toHaveText('83')
  await expect(p.getByTestId('seller')).toHaveText('0')
  await expect(p.getByTestId('refunds')).toHaveText('782')
  await expect(p.locator('.tp-lab tbody td[data-label="Refund"]')).toHaveText(['400', '190', '192'])
  await layout(p)
  await btn(p, 'Increase Buyer B quantity').click()
  await expect(noSale).toHaveAttribute('aria-pressed', 'false')
  await expect(p.getByTestId('price')).toHaveText('10')
  await expect(p.getByTestId('filled')).toHaveText('60')
  await expect(p.getByTestId('seller')).toHaveText('600')
  await expect(p.getByTestId('refunds')).toHaveText('192')
})
test('hand turns toward the pointer, pauses and switches to the keyed still', async ({ page: p }) => {
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.setViewportSize({ width: 1432, height: 860 })
  await p.goto('/')
  const canvas = p.locator('.fh-hand canvas')
  const pose = async () => Number(await canvas.getAttribute('data-pose'))
  await expect(canvas).toHaveAttribute('data-pose', /^\d+$/)
  await p.mouse.move(1, 440)
  await expect.poll(pose).toBe(0)
  const left = await canvas.evaluate((el) => (el as HTMLCanvasElement).toDataURL())
  await p.mouse.move(1430, 440)
  await expect.poll(pose).toBeGreaterThan(5)
  expect(await canvas.evaluate((el) => (el as HTMLCanvasElement).toDataURL())).not.toEqual(left)
  await btn(p, 'Pause page motion').click()
  const paused = await pose()
  await p.mouse.move(30, 600)
  await p.waitForTimeout(250)
  expect(await pose()).toBe(paused)
  // Switching to reduced motion must also work after losing connectivity.
  let posterReloads = 0
  await p.route('**/finance/hand.webp', (route) => {
    posterReloads++
    return route.abort('internetdisconnected')
  })
  await btn(p, 'Resume page motion').click()
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await expect(canvas).toHaveAttribute('data-pose', 'still')
  await expect(p.locator('.fh-node')).toBeDisabled()
  const still = await canvas.evaluate((el) => (el as HTMLCanvasElement).toDataURL())
  expect(still).not.toEqual(left)
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(btn(p, 'Pause page motion')).toBeEnabled()
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await expect(p.locator('.fh-node')).toBeDisabled()
  expect(await canvas.evaluate((el) => (el as HTMLCanvasElement).toDataURL())).toEqual(still)
  expect(posterReloads).toBe(0)
})
test('keyboard tier inspection, thresholds, theme preference and reset', async ({ page: p }) => {
  const issues = monitor(p)
  await p.goto('/')
  const details = p.locator('#tier-detail')
  const inspect = (n: number) => btn(p, 'Inspect ' + n + ' tpUSD tier')
  await inspect(8).focus()
  await p.keyboard.press('Enter')
  await expect(details).toContainText('99 eligible, 100 needed. 1 credit short.')
  await p.keyboard.press('Escape')
  await expect(inspect(8)).toHaveAttribute('aria-pressed', 'false')
  await expect(details).toContainText('from 10 to 8')
  await inspect(12).click()
  await expect(details).toContainText('0 eligible, 1 needed.')
  await inspect(10).click()
  await expect(details).toContainText('75 eligible, 60 needed.')
  await btn(p, 'Close tier details').click()
  await btn(p, 'Try 99 → 100').click()
  await inspect(8).click()
  await expect(details).toContainText('100 eligible, 100 needed. This is the best qualifying rate.')
  await expect(p.locator('html')).toHaveAttribute('data-theme', 'dark')
  await btn(p, 'Switch to light mode').click()
  await expect(p.getByTestId('requested')).toHaveText('100')
  await p.reload()
  await expect(p.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(p.getByTestId('requested')).toHaveText('99')
  await btn(p, 'Switch to dark mode').click()
  await expect(p.locator('html')).toHaveAttribute('data-theme', 'dark')
  expect(issues).toEqual([])
})
test('quick receipts, motion control and synthetic deposit paths', async ({ page: p }) => {
  const issues = monitor(p)
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.goto('/')
  await btn(p, 'Pause animations').click()
  await expect(p.locator('.tp-drift').first()).toHaveCSS('animation-name', 'none')
  await expect(p.getByText('2 of 3 orders filled')).toBeVisible()
  await btn(p, 'Open Buyer C receipt').click()
  await expect(p.getByRole('dialog')).toContainText('192 tpUSD')
  await p.keyboard.press('Escape')
  await btn(p, 'View split').click()
  await expect(p.getByRole('heading', { name: 'Where deposits go' })).toBeFocused()
  const flow = p.getByRole('region', { name: 'Illustrative deposit flow' })
  const check = async (deposit: string, seller: string, refund: string) => {
    await expect(flow.locator('.flow-total strong')).toHaveText(deposit)
    await expect(flow.locator('dd')).toHaveText([seller, refund])
  }
  await check('942', '750', '192')
  await btn(p, 'Buyer C deposit of 192 tpUSD').click()
  await check('192', '0', '192')
  await btn(p, 'Try 99 → 100').click()
  await expect(p.getByText('3 of 3 orders filled')).toBeVisible()
  await check('200', '200', '0')
  await btn(p, 'All buyers').click()
  await check('950', '800', '150')
  await btn(p, 'Play animations').click()
  await expect(p.locator('.tp-drift').first()).toHaveCSS('animation-name', 'tp-drift')
  await p.getByLabel('Buyer B quantity', { exact: true }).fill('')
  await expect(flow).toContainText('Complete all three quantities')
  await expect(btn(p, 'Open Buyer B receipt')).toBeDisabled()
  expect(issues).toEqual([])
})
test('3D rotation, tier isolation and interactive orbital objects', async ({ page: p }) => {
  const issues = monitor(p)
  await p.goto('/')
  const tier = btn(p, 'Inspect 10 tpUSD tier')
  const canvas = p.locator('.tp-curve canvas')
  async function drag(target: typeof tier, dx: number, dy: number) {
    const box = await target.boundingBox()
    if (!box) throw Error('Missing rotation surface')
    const x = box.x + box.width * 0.5,
      y = box.y + box.height * 0.5
    await p.mouse.move(x, y)
    await p.mouse.down()
    await p.mouse.move(x + dx, y + dy, { steps: 5 })
    await p.mouse.up()
  }
  const frame = () => canvas.evaluate((el) => (el as HTMLCanvasElement).toDataURL())
  await tier.hover()
  const initial = await frame()
  await drag(tier, 59, 0)
  await expect(tier).toHaveAttribute('aria-pressed', 'false')
  await expect.poll(async () => initial !== (await frame())).toBe(true)
  for (const label of ['Expand planetary rings', 'Split the cube', 'Burst the crystal']) {
    const control = btn(p, label)
    await control.click()
    await expect(control).toHaveAttribute('aria-pressed', 'true')
  }
  await btn(p, 'Try 99 → 100').click()
  await expect(btn(p, 'Split the cube')).toHaveAttribute('aria-pressed', 'true')
  await btn(p, '3D view').click()
  const viewer = p.getByRole('dialog', { name: '3D price tiers' })
  await expect(viewer).toContainText('100 eligible')
  await btn(p, 'Separate layers').click()
  const model = btn(p, 'Toggle model layers')
  await drag(model, 101, -49)
  await expect(model).toHaveAttribute('aria-pressed', 'true')
  await btn(p, 'Show 10 tpUSD tier').click()
  await expect(viewer).toContainText('A lower price qualifies')
  await btn(p, 'Show 12 tpUSD tier').click()
  await expect(viewer).toContainText('1 more credit needed')
  await model.focus()
  await p.keyboard.press('ArrowRight')
  await p.keyboard.press('Home')
  await p.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)
  await expect(btn(p, '3D view')).toBeFocused()
  await expect(p.getByTestId('price')).toHaveText('8')
  expect(issues).toEqual([])
})
test.describe('touch screen', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 800 } })
  test('mobile tier controls with touch input and reduced motion', async ({ page: p }) => {
    const issues = monitor(p)
    await p.goto('/')
    await btn(p, 'Expand planetary rings').tap()
    await expect(btn(p, 'Expand planetary rings')).toHaveAttribute('aria-pressed', 'true')
    await btn(p, '3D view').tap()
    await btn(p, 'Toggle model layers').tap()
    await expect(btn(p, 'Reassemble layers')).toBeVisible()
    await layout(p)
    await btn(p, 'Close 3D view').tap()
    await btn(p, 'Inspect 8 tpUSD tier').tap()
    await expect(p.locator('#tier-detail')).toContainText('1 credit short.')
    await btn(p, 'Try 99 → 100').tap()
    await expect(p.getByTestId('price')).toHaveText('8')
    await expect(p.locator('#tier-detail')).toContainText('75 → 100 filled')
    await expect(p.locator('.tp-powered')).toHaveCSS('animation-name', 'none')
    await expect(btn(p, 'Pause animations')).toBeHidden()
    await btn(p, 'View split').tap()
    await btn(p, 'Buyer A deposit of 400 tpUSD').tap()
    await expect(p.locator('.flow-outputs dd')).toHaveText(['320', '80'])
    await btn(p, 'Show escrow breakdown').tap()
    await expect(p.locator('.flow-math')).toHaveText('400 = 320 + 80')
    await btn(p, 'Hide escrow breakdown').tap()
    await layout(p)
    expect(issues).toEqual([])
  })
})
test('synthetic calculator, keyboard step and independent payments', async ({ page: p }) => {
  const issues = monitor(p)
  await p.goto('/')
  await expect(p.getByText('Illustrative orders · no blockchain writes').first()).toBeVisible()
  const verify = async (
    price: string,
    requested: string,
    filled: string,
    seller: string,
    refunds: string,
  ) => {
    for (const [k, v] of Object.entries({ price, requested, filled, seller, refunds }))
      await expect(p.getByTestId(k)).toHaveText(v)
  }
  await verify('10', '99', '75', '750', '192')
  await btn(p, 'Try 99 → 100').click()
  await verify('8', '100', '100', '800', '150')
  await btn(p, 'View Buyer A receipt').click()
  await expect(p.getByRole('dialog')).toContainText('80')
  await p.keyboard.press('Escape')
  await btn(p, 'Reset').click()
  const increase = btn(p, 'Increase Buyer C quantity')
  await increase.focus()
  await p.keyboard.press('Enter')
  await expect(increase).toBeFocused()
  await verify('8', '100', '100', '800', '150')
  await p.getByLabel('Buyer A quantity', { exact: true }).fill('101')
  await expect(p.getByRole('alert')).toBeVisible()
  await btn(p, '99 credits').click()
  for (const x of ['A', 'B']) await p.getByLabel('Buyer ' + x + ' ceiling').selectOption('8')
  await verify('No deal', '99', '0', '0', '792')
  await btn(p, '100 credits').click()
  await verify('8', '100', '100', '800', '150')
  expect(issues).toEqual([])
})
for (const width of [360, 390, 768, 1440])
  test('responsive navigation ' + width, async ({ page: p }) => {
    const issues = monitor(p)
    await p.setViewportSize({ width, height: 900 })
    await p.goto('/')
    await p.evaluate(() => document.fonts.ready)
    await layout(p)
    await expect(p.getByRole('main')).toHaveCount(1)
    await p.getByRole('link', { name: 'Verify on testnet' }).click()
    await expect(p.getByRole('heading', { name: 'Verify a round' })).toBeVisible()
    await btn(p, 'What can I verify?').click()
    await expect(p.locator('.desk-guide')).toBeVisible()
    await p.keyboard.press('Escape')
    await expect(p.locator('.desk-guide')).toBeHidden()
    await expect(p.getByRole('alert')).toContainText('Not deployed')
    await layout(p)
    await p.goBack()
    await expect(p.getByTestId('price')).toHaveText('10')
    await p.reload()
    await expect(p.getByRole('navigation')).toBeVisible()
    expect(issues).toEqual([])
  })
test('real SDK worker and WASM start on production origin, no manifest, no test bridge', async ({
  page: p,
}) => {
  const issues = monitor(p)
  const requests: string[] = []
  p.on('request', (r) => requests.push(r.url()))
  await p.goto('/verify/0')
  await expect(p.getByRole('alert')).toContainText('Not deployed')
  await btn(p, 'Check browser encryption').click()
  await expect(p.getByText(/Encryption worker and WASM available/)).toBeVisible()
  expect(requests.some((x) => x.endsWith('/zama/tfhe.wasm'))).toBe(true)
  expect(requests.some((x) => x.includes('__rehearsal'))).toBe(false)
  await expect(p.getByText('Local simulation', { exact: false })).toHaveCount(0)
  expect(issues).toEqual([])
})
test('test wallet rejection, chain guard, no public execution', async ({ page: p }) => {
  await p.addInitScript(() => {
    let n = 0
    Object.assign(window, {
      ethereum: {
        request: async ({ method }: { method: string }) => {
          if (method === 'eth_requestAccounts' && ++n === 1)
            throw Object.assign(Error('user rejected'), { code: 4001 })
          if (method === 'eth_chainId') return '0x38'
          if (method === 'eth_accounts' || method === 'eth_requestAccounts')
            return ['0x0000000000000000000000000000000000000012']
          throw Error('user rejected')
        },
      },
    })
  })
  await p.goto('/rounds')
  await btn(p, 'Connect wallet').click()
  await expect(p.getByRole('alert')).toContainText('rejected')
  await btn(p, 'Connect wallet').click()
  await expect(p.getByRole('alert')).toContainText('Unsupported network')
  await expect(btn(p, 'Switch to BSC Testnet')).toBeVisible()
  await p.goto('/orders')
  await expect(p.getByRole('heading', { name: 'My orders' })).toBeVisible()
})
test('unavailable RPC fails closed with a retry path', async ({ page: p }) => {
  // Explicitly intercepted control data. No real RPC or wallet is used.
  const stub = {
    address: '0x' + '1'.repeat(40),
    block: 1,
    codeHash: '0x' + '2'.repeat(64),
    hash: '0x' + '3'.repeat(64),
  }
  await p.route('**/deployments/97.json', (r) =>
    r.fulfill({
      json: { chainId: 97, abi: 'tierpact-v1', version: 1, rounds: [], factory: stub, token: stub },
    }),
  )
  let attempts = 0
  await p.route('https://*.bnbchain.org/**', (r) => {
    attempts++
    return r.abort('internetdisconnected')
  })
  await p.goto('/verify')
  await expect(p.getByRole('alert')).toContainText(/unavailable|RPC|connection/i, { timeout: 40000 })
  expect(attempts).toBeGreaterThan(0)
  await expect(btn(p, 'Retry connection')).toBeVisible()
  await expect(btn(p, 'Encrypt and submit')).toHaveCount(0)
})
test('wallet events during authorization and on disconnect reset the session', async ({ page: p }) => {
  await p.addInitScript(() => {
    const handlers: Record<string, () => void> = {}
    const accounts = ['0x1234000000000000000000000000000000005678']
    Object.assign(window, {
      ethereum: {
        on: (name: string, cb: () => void) => {
          handlers[name] = cb
        },
        request: async ({ method }: { method: string }) => {
          if (method === 'eth_requestAccounts') handlers.accountsChanged()
          return method === 'eth_chainId' ? '0x61' : accounts
        },
      },
      testDisconnect: () => handlers.disconnect(),
    })
  })
  await p.goto('/verify')
  await btn(p, 'Connect wallet').click()
  await expect(btn(p, '0x1234…5678 · Lock')).toBeVisible()
  await p.evaluate(() => Reflect.get(window, 'testDisconnect')())
  await expect(btn(p, 'Connect wallet')).toBeVisible()
  await expect(p.getByRole('alert')).toContainText('Not deployed')
})
test('missing crypto asset is recoverable and leaves Explore usable', async ({ page: p }) => {
  await p.route('**/zama/tfhe.wasm', (r) => r.fulfill({ contentType: 'text/html', body: 'unavailable' }))
  await p.goto('/verify')
  await btn(p, 'Check browser encryption').click()
  await expect(p.getByText(/Encryption unavailable/)).toBeVisible()
  await p.getByRole('link', { name: 'Explore scenario' }).click()
  await expect(p.getByTestId('requested')).toHaveText('99')
})
const act = async (p: Page, name: string) => {
  await btn(p, name).click()
  await expect(p.locator('fieldset')).toBeEnabled({ timeout: 20000 })
  await expect(p.locator('.status .error')).toHaveCount(0)
}
const role = async (p: Page, n: number) => {
  await p.getByLabel('Local account').selectOption(String(n))
  await expect(p.locator('fieldset')).toBeEnabled()
  await expect(p.locator('.sync')).toBeVisible()
}
async function create(p: Page) {
  await p.goto(local + '/rounds')
  await p.getByText('Launch a round').click()
  await act(p, 'Create round')
  await expect(p.locator('.sync')).toBeVisible()
}
test('Hardhat browser lifecycle, private relock, one-credit spend, seller check-in and public receipts', async ({
  page: p,
}) => {
  const issues = monitor(p)
  await create(p)
  await role(p, 1)
  await p.setViewportSize({ width: 390, height: 880 })
  await layout(p)
  const units = p.getByLabel('Credits', { exact: true })
  await units.fill('0')
  await expect(btn(p, 'Submit local order')).toBeDisabled()
  await units.fill('60')
  await p.getByLabel('Maximum per credit').selectOption('12')
  await act(p, 'Claim 1,000 tpUSD')
  await act(p, 'Grant vault access')
  await act(p, 'Submit local order')
  await expect(p.getByText(/Order recorded/).first()).toBeVisible()
  await act(p, 'Revoke vault access')
  await act(p, 'Unlock receipt')
  await expect(p.getByText('Escrow confirmed')).toBeVisible()
  await role(p, 2)
  await expect(p.getByText('Escrow confirmed')).toHaveCount(0)
  await expect(btn(p, 'Unlock receipt')).toHaveCount(0)
  await act(p, 'Jump to deadline')
  await act(p, 'Advance round')
  await expect(p.getByText('Tier proof pending', { exact: true })).toBeVisible()
  await act(p, 'Publish tier proof')
  await role(p, 1)
  await expect(p.getByText(/Locked/)).toBeVisible()
  await act(p, 'Unlock receipt')
  await expect(p.locator('.private')).toContainText('120 tpUSD')
  await act(p, 'Withdraw refund')
  await act(p, 'Redeem one credit')
  await act(p, 'Unlock receipt')
  await expect(p.locator('.private')).toContainText('Credit spent')
  await expect(p.locator('.private')).toContainText('59')
  await role(p, 0)
  await act(p, 'Unlock receipt')
  await expect(p.locator('.private')).toContainText('600 tpUSD')
  await act(p, 'Withdraw proceeds')
  await act(p, 'Verify spend')
  await act(p, 'Check in once')
  await expect(p.getByText(/9,592 primes/)).toBeVisible()
  await act(p, 'Verify spend')
  await expect(p.getByText(/Already checked in/)).toBeVisible()
  await p.getByText('View public evidence').click()
  await expect(p.getByText('TierVerified')).toBeVisible()
  await expect(p.getByText('CheckedIn')).toBeVisible()
  await layout(p)
  expect(issues).toEqual([])
})
test('stalled Hardhat round goes to independent refund-only recovery', async ({ page: p }) => {
  await create(p)
  await role(p, 3)
  await act(p, 'Claim 1,000 tpUSD')
  await act(p, 'Grant vault access')
  await act(p, 'Submit local order')
  await act(p, 'Jump to recovery')
  await act(p, 'Start recovery')
  await act(p, 'Unlock receipt')
  await expect(p.locator('.private')).toContainText('200 tpUSD')
  await expect(btn(p, 'Redeem one credit')).toHaveCount(0)
  await act(p, 'Distribute next refund')
  await act(p, 'Unlock receipt')
  await expect(btn(p, 'Withdraw refund')).toBeDisabled()
})
