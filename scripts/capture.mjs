// Run with the loopback preview and a fresh rehearsal server. Never connects to a wallet.
// After npm run verify:bsc and npm run build, use npm run capture -- --require-bsc.

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from '@playwright/test'

const dir = 'submission/screenshots'
const encodeOnly = process.argv.includes('--encode-only')
const raw = '.local/raw.webm'
const stateFile = '.local/capture-state.json'
const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
const manifest = 'deployments/97.json'
const verified = 'evidence/bsc-verified.json'
const state = encodeOnly && existsSync(stateFile) ? read(stateFile) : undefined
let preRoll = state?.preRoll ?? 0
// Re-encoding cannot upgrade a local recording into a testnet recording.
const mode = encodeOnly
  ? (state?.mode ?? 'local')
  : !existsSync(manifest)
    ? 'local'
    : existsSync(verified) && read(verified).verified === true
      ? 'public'
      : 'partial'
const publicCut = mode === 'public'
if (process.argv.includes('--require-bsc')) {
  assert(publicCut, 'Both verified rounds are required. Run npm run verify:bsc and npm run build first.')
}
const inserts = publicCut
  ? [
      { start: 44, stop: 52, file: dir + '/bsc-99.png' },
      { start: 90, stop: 99, file: dir + '/bsc-100.png' },
      { start: 162, stop: 171, file: dir + '/bsc-proof.png' },
    ]
  : []
const fingerprints = () => Object.fromEntries([raw, ...inserts.map((s) => s.file)].map((f) => [f, sha(f)]))
if (state) assert.deepEqual(fingerprints(), state.hashes, 'Capture files changed. Record again.')
const explorer = 'https://testnet.bscscan.com/tx/'
const proofLinks = state?.links ?? []
const cues = [
  [
    0,
    'Open TierPact and try the demo',
    'Three competing startups want a volume rate. None wants to share a budget spreadsheet.',
  ],
  [
    8,
    'Focus on the tiers',
    'TierPact checks three prices independently. Only fully funded orders willing to pay that price count.',
  ],
  [
    15,
    'Read the synthetic buyer table',
    'At 99 requests, 75 fill at 10 each. C caps the price at 8 and gets all 192 back.',
  ],
  [23, 'Increase C by one', 'Raise C from 24 to 25. The group now qualifies for 8 per credit.'],
  [
    30,
    'Inspect the new totals',
    'All 100 fill. A gets 80 back and B gets 70. The seller receives 800 test units.',
  ],
  [
    38,
    'Open the synthetic receipt',
    'The 150 refund comes from escrow. The difference from a 1,200 list price is 400.',
  ],
  [
    44,
    publicCut ? 'Read the 99-credit testnet round' : 'Open the local seller view',
    publicCut
      ? 'On BSC testnet, Zama processed encrypted orders. The first vault proves a final price of 10 tpUSD.'
      : 'This is a local Hardhat rehearsal with no confidentiality. The seller fixes the terms and deadline.',
  ],
  [
    52,
    'Choose Buyer A on Hardhat',
    'Now a local rehearsal with no confidentiality. Each test buyer can claim 1,000 tpUSD once.',
  ],
  [
    60,
    'Grant operator access and submit',
    'A requests 40 at a ceiling of 10. A short operator grant lets this vault pull the deposit.',
  ],
  [
    68,
    'Record B and C in separate accounts',
    'B requests 35 at 10. C requests 25 at 8. A public confirmation alone cannot prove funding.',
  ],
  [
    76,
    'Jump to the local deadline',
    'A visitor can freeze the price and process the next slot. The seller has no veto.',
  ],
  [
    84,
    'Publish the proof',
    'The vault can already pay. A separate proof reveals just the final tier, here using the local host.',
  ],
  [
    90,
    publicCut ? 'Read the 100-credit testnet round' : 'View local transaction history',
    publicCut
      ? 'On BSC testnet, the second vault proves 8 tpUSD. Anyone can check the order receipts without a wallet.'
      : 'Public records show timing, wallets and actions. A verified price still needs the correct contract code.',
  ],
  [
    99,
    'Switch to A and unlock',
    'Back in the local rehearsal, A unlocks a receipt. A deposited 400 and owes 320 for 40 credits.',
  ],
  [
    108,
    'Withdraw and reopen the receipt',
    'A withdraws 80. The balance now distinguishes a completed payment from a pending refund.',
  ],
  [116, 'Spend a credit', 'One redemption leaves 39 usable credits. A failed spend would debit zero.'],
  [
    124,
    'Switch to the seller',
    'The buyer view locks. The seller can read the final 800, withdraw it and check an attempt.',
  ],
  [
    134,
    'Check in and compute',
    'A successful check-in runs a browser sieve. It finds 9,592 primes through 100,000. This is a demo job.',
  ],
  [
    144,
    'Create another local round',
    'A second local round stalls. B deposits 200 and the 24-hour grace period expires before settlement.',
  ],
  [
    153,
    'Activate recovery and withdraw',
    'All 200 deposited go back to B. The seller gets zero. No credits survive recovery.',
  ],
  [
    162,
    publicCut
      ? 'Inspect the public transaction links'
      : mode === 'partial'
        ? 'Try a synthetic no-sale'
        : 'Check browser support',
    publicCut
      ? 'BscScan links show each testnet payout attempt, check-in and tier proof. Private amounts stay hidden.'
      : mode === 'partial'
        ? 'All three buyers cap the price at 8. With only 99 requests, no tier qualifies. All 792 go back.'
        : 'The browser checks its encryption worker and WASM without a wallet. This cut shows no public settlement.',
  ],
  [
    171,
    'Return to Explore',
    'A first pilot could test pricing with a compute vendor. Buy together. Keep budgets private.',
  ],
]
const stamp = (s) => new Date(s * 1000).toISOString().slice(11, 19)
const end = (i) => cues[i + 1]?.[0] ?? 180
mkdirSync(dir, { recursive: true })
mkdirSync('.local/recordings', { recursive: true })
function writeScript() {
  writeFileSync(
    'submission/captions.srt',
    cues
      .map(([t, , line], i) => [i + 1, stamp(t) + ',000 --> ' + stamp(end(i)) + ',000', line, ''].join('\n'))
      .join('\n'),
  )
  writeFileSync(
    'submission/NARRATION.md',
    [
      '# Three-minute walkthrough',
      '',
      'Silent, captioned Chromium walkthrough. Use the lines below as a voice script. All orders shown are synthetic. Hardhat is a cleartext development host.',
      '',
      publicCut
        ? 'The shots labeled BSC Testnet are stills from the read-only app on chain 97. The two vaults executed real encrypted transactions with zero-value test tokens. Individual receipts and account switches are shown only on Hardhat. The disclosed example inputs are separate from the proof of a final tier.'
        : 'This recording demonstrates the scenario and local rehearsal only. It does not establish a verified BSC settlement.',
      ...proofLinks,
      '',
      '| Time | Screen action | Narration |',
      '| --- | --- | --- |',
      ...cues.map(
        ([t, shot, line], i) =>
          '| ' + stamp(t).slice(3) + '–' + stamp(end(i)).slice(3) + ' | ' + shot + ' | ' + line + ' |',
      ),
      '',
      '## Before publication',
      '',
      publicCut
        ? 'The recording shows public BscScan links. It omits the live wallet prompt and testnet private decryption screens. Use an authorized test identity for any additional footage. Check the cut again after editing.'
        : 'Replace the local order and settlement footage with genuine chain 97 wallet confirmations, explorer links, authorized decryption and proof replay. Record final links and operator scope. Check the cut again after editing.',
      '',
      'For a human narration recorded as voice.wav, run this from the repository root.',
      '',
      '```sh',
      'ffmpeg -i submission/TierPact-rehearsal.mp4 -i voice.wav -map 0:v -map 1:a -c:v copy -c:a aac -af apad -t 180 -movflags +faststart submission/narrated.mp4',
      '```',
      '',
    ].join('\n'),
  )
}
const bin = '.local/media/imageio_ffmpeg/binaries'
const ffmpeg =
  process.env.FFMPEG ||
  (existsSync(bin)
    ? resolve(
        bin,
        readdirSync(bin).find((f) => f.endsWith('.exe')),
      )
    : 'ffmpeg')
const rehearsalPort = Number(process.env.REHEARSAL_PORT || 4188)
assert(Number.isInteger(rehearsalPort) && rehearsalPort > 1023 && rehearsalPort <= 65535)
const local = 'http://127.0.0.1:' + rehearsalPort
const preview = 'http://127.0.0.1:4189'
// Finish slow public RPC reads before starting the recording clock. Each insert is
// an unmodified viewport from the production UI, never a mock response or fixture.
async function publicShots(browser) {
  const deployment = read(manifest)
  const report = read(verified)
  assert.equal(deployment.chainId, 97)
  assert.equal(report.chainId, 97)
  assert.equal(report.verified, true)
  const page = await browser.newPage({ viewport: { width: 1920, height: 960 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(90000)
  const published = await page.request.get(preview + '/deployments/97.json')
  assert(published.ok(), 'Build and serve the latest deployment manifest.')
  assert.deepEqual(await published.json(), deployment, 'Stale preview. Rebuild after npm run verify:bsc.')
  const snap = async (index) => {
    assert.equal(await page.locator('.error, .local, .private').count(), 0)
    assert.equal(await page.locator('fieldset:disabled').count(), 0)
    await page.screenshot({ path: inserts[index].file })
  }
  for (const [i, scenario] of [99, 100].entries()) {
    const entry = deployment.rounds.find((r) => r.scenario === scenario)
    assert(entry && Number.isSafeInteger(entry.id) && entry.id >= 0)
    const round = report.rounds.find((r) => r.id === entry.id && r.address === entry.address)
    assert(round && round.phase === 'Ready' && round.slots === 3 && round.cursor === 3)
    assert.equal(round.tier, scenario === 99 ? 10 : 8)
    assert.equal(round.token, deployment.token.address)
    const url = preview + '/verify/' + entry.id
    console.log('Reading public testnet receipts', url)
    await page.goto(url)
    await page.evaluate(() => {
      document.body.style.zoom = '1.25'
    })
    await page.locator('.sync, .status .error').first().waitFor()
    assert.equal(await page.locator('.sync').count(), 1, 'No verified browser replay for ' + url)
    await page.locator('fieldset.controls:enabled').waitFor()
    await page.getByRole('heading', { name: entry.product, exact: true }).waitFor()
    await page
      .getByText(round.tier + ' tpUSD', { exact: true })
      .first()
      .waitFor()
    const tx = (action) => {
      const match = round.records.find((r) => r.action === action)
      assert(match && /^0x[0-9a-f]{64}$/i.test(match.hash) && entry.txs.includes(match.hash))
      return explorer + match.hash
    }
    for (const event of [
      'OrderRecorded',
      'RefundSent',
      'ProceedsSent',
      'Redeemed',
      'CheckedIn',
      'TierVerified',
    ]) {
      const link = page
        .locator('.history li')
        .filter({ hasText: event })
        .locator('a[href="' + tx(event) + '"]')
      assert(await link.count(), 'Missing public transaction link for ' + event)
    }
    proofLinks.push(
      '',
      `Round #${entry.id} · ${round.tier} tpUSD · [Order transaction](${tx('OrderRecorded')}) · [Tier proof](${tx('TierVerified')})`,
    )
    await page.evaluate(() => document.fonts.ready)
    // Keep the product title, tier and first order receipt within the same frame.
    await page
      .locator('.history a[href="' + tx('OrderRecorded') + '"]')
      .first()
      .evaluate((order) => {
        const title = document.querySelector('.desk-banner')
        const height = order.getBoundingClientRect().bottom - title.getBoundingClientRect().top
        document.body.style.zoom = String(Math.min(1.25, (1.25 * (innerHeight - 60)) / height))
        title.scrollIntoView({ block: 'start' })
        scrollBy(0, -16)
      })
    await snap(i)
    if (scenario === 100) {
      await page
        .locator('.history a[href="' + tx('CheckedIn') + '"]')
        .first()
        .evaluate((el) => el.scrollIntoView({ block: 'center' }))
      await snap(2)
    }
  }
  await page.close()
}
async function gallery(browser) {
  const shot = await browser.newPage({ viewport: { width: 1440, height: 1080 }, reducedMotion: 'reduce' })
  shot.setDefaultTimeout(90000)
  const save = async (file, fullPage = false) => {
    await shot.evaluate(() => document.fonts.ready)
    await shot.screenshot({ path: dir + '/' + file + '.png', fullPage })
  }
  if (publicCut) {
    const entry = read(manifest).rounds.find((r) => r.scenario === 100)
    await shot.goto(preview + '/verify/guide')
    await shot.getByRole('button', { name: 'Buyer C', exact: true }).click()
    await shot.getByText('192 tpUSD', { exact: true }).waitFor()
    await save('guide', true)
    await shot.setViewportSize({ width: 390, height: 844 })
    await shot.getByRole('button', { name: '100 credits', exact: true }).click()
    await shot.getByRole('button', { name: 'Buyer A', exact: true }).click()
    await shot.locator('.guide summary').click()
    await shot.getByRole('slider').press('End')
    await shot.getByRole('slider').blur()
    await shot.evaluate(() => window.scrollTo(0, 0))
    await save('mobile-guide', true)
    await shot.setViewportSize({ width: 1440, height: 1080 })
    await shot.goto(preview + '/verify')
    await shot.getByText('Verified tier', { exact: true }).first().waitFor()
    await shot.getByText('8 tpUSD', { exact: true }).first().waitFor()
    await shot.getByText('10 tpUSD', { exact: true }).first().waitFor()
    await save('verification')
    await shot.goto(preview + '/verify/' + entry.id)
    await shot.locator('.sync').waitFor()
    await shot.getByRole('heading', { name: entry.product, exact: true }).waitFor()
    await shot.locator('.history li').filter({ hasText: 'TierVerified' }).first().waitFor()
    await save('public-dark')
  }
  await shot.setViewportSize({ width: 390, height: 844 })
  await shot.goto(preview)
  await shot.locator('.fh-hand canvas[data-pose="still"]').waitFor()
  await save('mobile-landing')
  await shot.setViewportSize({ width: 390, height: 920 })
  await shot.getByRole('button', { name: 'Try the demo', exact: true }).click()
  await save('mobile-explore')
  await shot.close()
}
async function film() {
  const browser = await chromium.launch()
  try {
    if (publicCut) await publicShots(browser)
    await gallery(browser)
    const shot = await browser.newPage({ viewport: { width: 1440, height: 1110 }, reducedMotion: 'reduce' })
    await shot.goto(local + '/rounds')
    await shot.getByText('Local simulation', { exact: false }).waitFor()
    await shot.locator('.launch').waitFor()
    await shot.locator('fieldset:enabled').waitFor()
    assert.equal(
      await shot.locator('a[href^="/rounds/"]').count(),
      0,
      'Restart npm run rehearsal for a fresh local chain.',
    )
    await shot.goto(preview)
    await shot.waitForLoadState('networkidle')
    const save = async (p, file) => {
      await p.evaluate(() => document.fonts.ready)
      await p.screenshot({ path: dir + '/' + file + '.png' })
    }
    await shot.setViewportSize({ width: 1440, height: 900 })
    await shot.locator('.fh-hand canvas[data-pose="still"]').waitFor()
    await save(shot, 'landing')
    await shot.setViewportSize({ width: 1440, height: 1110 })
    await shot.getByRole('button', { name: 'Try the demo', exact: true }).click()
    await save(shot, '99')
    await shot.getByRole('button', { name: '3D view', exact: true }).click()
    await shot.getByRole('button', { name: 'Separate layers', exact: true }).click()
    await shot.getByRole('dialog').screenshot({ path: dir + '/3d-view.png' })
    await shot.getByRole('button', { name: 'Close 3D view' }).click()
    await shot.locator('.tp-flow').screenshot({ path: dir + '/deposit-flow.png' })
    await shot.locator('#lab').evaluate((el) => el.scrollIntoView())
    await shot.getByRole('button', { name: 'Try 99 → 100', exact: true }).click()
    await save(shot, '100')
    await save(shot, 'dark')
    await shot.getByRole('button', { name: 'Switch to light mode' }).click()
    await save(shot, 'light')
    await shot.getByRole('button', { name: 'Switch to dark mode' }).click()
    await shot.getByLabel('View Buyer A receipt').click()
    await save(shot, 'buyer-receipt')
    await shot.keyboard.press('Escape')
    await shot.setViewportSize({ width: 1440, height: 810 })
    await shot.evaluate(() => scrollTo(0, 0))
    await shot.screenshot({ path: 'submission/thumbnail.png' })
    const p = await browser.newPage({
      viewport: { width: 1920, height: 960 },
      recordVideo: { dir: '.local/recordings', size: { width: 1920, height: 960 } },
      reducedMotion: 'no-preference',
    })
    p.setDefaultTimeout(9500)
    let begin = Date.now()
    const time = async (t) => {
      const offset = t * 1000 - (Date.now() - begin)
      if (offset > 0) await p.waitForTimeout(offset)
      console.log('Cue', t, 'elapsed', ((Date.now() - begin) / 1000).toFixed(1))
    }
    const top = async () =>
      p.evaluate(() => {
        const lab = document.getElementById('lab')
        if (lab) lab.scrollIntoView()
        else scrollTo(0, 0)
      })
    const focus = async (locator) => locator.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    const go = async (url) => {
      await p.goto(url)
      await p.evaluate(() => {
        if (!document.getElementById('lab')) document.body.style.zoom = '1.24'
      })
    }
    const btn = (name) => p.getByRole('button', { name, exact: true })
    const checkReceipt = async (label, value) => {
      const row = p.locator('.private .info').filter({ has: p.getByText(label, { exact: true }) })
      assert.equal(await row.locator('dd').textContent(), value, 'Unexpected local ' + label)
    }
    const click = async (name) => {
      const button = btn(name)
      await focus(button)
      await button.hover()
      await p.waitForTimeout(160)
      await button.click()
      if (await p.locator('fieldset').count())
        await p.waitForFunction(() => !document.querySelector('fieldset')?.disabled)
      if (await p.locator('.status .error').count()) throw Error('Local operation refused at ' + name)
    }
    const launch = async () => {
      await go(local + '/rounds')
      await p.getByText('Launch a round').click()
      await click('Create round')
      await p.locator('.sync').waitFor()
    }
    const role = async (n) => {
      await top()
      await p.getByLabel('Local account').selectOption(String(n))
      await p.locator('.sync').waitFor()
    }
    const choose = async (q, m) => {
      await p.getByLabel('Credits', { exact: true }).fill(String(q))
      await p.getByLabel('Maximum per credit').selectOption(String(m))
    }
    const order = async () => {
      if (await btn('Claim 1,000 tpUSD').count()) await click('Claim 1,000 tpUSD')
      await click('Grant vault access')
      await click('Submit local order')
      await btn('Unlock receipt').waitFor()
    }
    await go(preview)
    // Exclude decoding from the final cut, then record an actual pointer-driven turn.
    await p.waitForFunction(() => /^\d+$/.test(document.querySelector('.fh-hand canvas')?.dataset.pose))
    await p.mouse.move(960, 510)
    await p.waitForTimeout(550)
    preRoll = (Date.now() - begin) / 1000
    begin = Date.now()
    await p.mouse.move(80, 410, { steps: 6 })
    await time(1.3)
    await p.mouse.move(1800, 585, { steps: 10 })
    await time(3.1)
    await p.mouse.move(960, 440, { steps: 6 })
    await time(4.4)
    await p.emulateMedia({ reducedMotion: 'reduce' })
    await btn('Try the demo').click()
    await time(7)
    await btn('3D view').click()
    await time(9)
    await btn('Separate layers').click()
    await time(11)
    await btn('Rotate right').click()
    await time(14)
    await btn('Close 3D view').click()
    await focus(p.getByRole('table'))
    await time(22)
    await click('Increase Buyer C quantity')
    await top()
    await time(29)
    await focus(p.locator('.tp-flow'))
    await time(32)
    await btn('Show escrow breakdown').click()
    await time(37)
    await click('View Buyer A receipt')
    await time(44)
    await launch()
    await p.getByText('Local simulation', { exact: false }).waitFor()
    await time(51)
    await role(1)
    await choose(40, 10)
    await shot.setViewportSize({ width: 390, height: 920 })
    await shot.goto(p.url())
    await shot.getByLabel('Local account').selectOption('1')
    await shot.getByLabel('Credits', { exact: true }).fill('40')
    await shot.getByLabel('Maximum per credit').selectOption('10')
    await shot.evaluate(() => scrollTo(0, 0))
    await save(shot, 'mobile-order')
    await time(58)
    await click('Claim 1,000 tpUSD')
    await time(61)
    await click('Grant vault access')
    await time(64)
    await click('Submit local order')
    await time(67)
    await role(2)
    await choose(35, 10)
    await order()
    await time(71)
    await role(3)
    await choose(25, 8)
    await order()
    await time(75)
    await role(4)
    await click('Jump to deadline')
    await time(79)
    await click('Advance round')
    await time(85)
    await click('Publish tier proof')
    await p.getByText('8 tpUSD', { exact: true }).first().waitFor()
    await time(90)
    if (!publicCut) {
      await p.getByText('View public evidence').click()
      await p.getByText('TierVerified').first().waitFor()
      await time(94)
      await focus(p.getByText('TierVerified').first())
      await time(98)
      await p.getByText('Open round', { exact: true }).click()
    } else await time(98)
    await role(1)
    await time(101)
    await click('Unlock receipt')
    await focus(p.locator('.private'))
    await checkReceipt('Actual deposit', '400 tpUSD')
    await checkReceipt('Charged', '320 tpUSD')
    await checkReceipt('Refund available', '80 tpUSD')
    await time(107)
    await click('Withdraw refund')
    await click('Unlock receipt')
    await checkReceipt('Refund received', '80 tpUSD')
    await focus(p.locator('.private'))
    await time(115)
    await click('Redeem one credit')
    await click('Unlock receipt')
    await focus(p.locator('.private'))
    await p.getByText(/Credit spent/).waitFor()
    await checkReceipt('Usable credits', '39')
    await time(123)
    await role(0)
    await click('Unlock receipt')
    await time(127)
    await click('Withdraw proceeds')
    await click('Unlock receipt')
    await checkReceipt('Received', '800 tpUSD')
    await time(131)
    await click('Verify spend')
    await time(135)
    await click('Check in once')
    await focus(p.getByText(/9,592 primes/))
    await time(143)
    await launch()
    await role(2)
    await choose(25, 8)
    await order()
    await time(149)
    await click('Jump to recovery')
    await time(152)
    await click('Start recovery')
    await click('Unlock receipt')
    await checkReceipt('Actual deposit', '200 tpUSD')
    await time(156)
    await click('Withdraw refund')
    await click('Unlock receipt')
    await checkReceipt('Refund received', '200 tpUSD')
    await checkReceipt('Charged', '0 tpUSD')
    await checkReceipt('Usable credits', '0')
    await focus(p.locator('.private'))
    assert.equal(await btn('Withdraw refund').isDisabled(), true)
    await time(162)
    if (mode === 'local') {
      await go(preview + '/verify')
      await time(164)
      await click('Check browser encryption')
      await p.getByText(/worker and WASM available/).waitFor()
    } else if (mode === 'partial') {
      await go(preview)
      for (const role of ['A', 'B']) await p.getByLabel('Buyer ' + role + ' ceiling').selectOption('8')
      assert.equal(await p.getByTestId('price').textContent(), 'No deal')
      assert.equal(await p.getByTestId('refunds').textContent(), '792')
      await focus(p.getByRole('table'))
    } else {
      await go(preview)
    }
    await time(171)
    if (!publicCut) await go(preview)
    await time(174)
    await click('Try 99 → 100')
    await top()
    await time(181)
    const video = p.video()
    await p.close()
    await video.saveAs(raw)
    // Match caption cues to recorded frames even when Chromium's encoder starts late.
    const metadata = spawnSync(ffmpeg, ['-nostdin', '-hide_banner', '-i', raw], { encoding: 'utf8' })
    const length = /Duration: (\d+):(\d+):(\d+\.\d+)/.exec(metadata.stderr ?? '')
    if (length) {
      const seconds = Number(length[1]) * 3600 + Number(length[2]) * 60 + Number(length[3])
      preRoll = Math.max(0, seconds - 181)
    }
    writeFileSync(
      stateFile,
      JSON.stringify({ mode, preRoll, hashes: fingerprints(), links: proofLinks }, null, 2),
    )
  } finally {
    await browser.close()
  }
}
if (!encodeOnly) await film()
const ff = (args) => {
  const res = spawnSync(ffmpeg, ['-nostdin', '-hide_banner', '-loglevel', 'error', '-y', ...args], {
    stdio: 'inherit',
  })
  if (res.status !== 0) throw Error('FFmpeg failed. Set FFMPEG to an executable with libass.')
}
const assTime = (t) => stamp(t).slice(1) + '.00'
function tag(t) {
  if (inserts.some((s) => t >= s.start && t < s.stop)) return 'BSC TESTNET · 97'
  if (t < 44 || t >= 171 || (mode === 'partial' && t === 162)) return 'SCENARIO LAB'
  return t === 162 ? 'BROWSER CHECK' : 'HARDHAT · LOCAL'
}
const split = (line) => {
  const parts = line.split(' ')
  let best = 1
  for (let n = 1; n < parts.length; n++)
    if (
      Math.abs(line.length / 2 - parts.slice(0, n).join(' ').length) <
      Math.abs(line.length / 2 - parts.slice(0, best).join(' ').length)
    )
      best = n
  return parts.slice(0, best).join(' ') + '\\N' + parts.slice(best).join(' ')
}
writeFileSync(
  '.local/titles.ass',
  [
    '[Script Info]',
    'ScriptType: v4.00+',
    'PlayResX: 1920',
    'PlayResY: 1080',
    'WrapStyle: 2',
    '[V4+ Styles]',
    'Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding',
    'Style: Text,Arial,39,&H00E3EBF3,&H00E3EBF3,&H0016131B,&H0016131B,0,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1',
    'Style: Tag,Arial,26,&H008BBCEF,&H008BBCEF,&H0016131B,&H0016131B,-1,0,0,0,100,100,1,0,1,0,0,5,0,0,0,1',
    '[Events]',
    'Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text',
    ...cues.map(
      ([t], i) =>
        'Dialogue: 0,' +
        assTime(t) +
        ',' +
        assTime(end(i)) +
        ',Tag,,0,0,0,,{\\pos(185,1020)}TIERPACT\\N' +
        tag(t),
    ),
    ...cues.map(
      ([t, , line], i) =>
        'Dialogue: 0,' +
        assTime(t) +
        ',' +
        assTime(end(i)) +
        ',Text,,0,0,0,,{\\pos(1115,1020)}' +
        split(line),
    ),
  ].join('\n'),
)
const filters = [
  '[0:v]fps=24[v0]',
  ...inserts.map(
    ({ start, stop }, i) =>
      `[v${i}][${i + 1}:v]overlay=eof_action=repeat:enable='gte(t,${start})*lt(t,${stop})'[v${i + 1}]`,
  ),
]
// An optional retake is restricted to the same synthetic landing and calculator shots.
// It cannot replace the order change, the local transactions or any chain evidence.
const retake = state?.opening
const openingInput = []
let picture = 'v' + inserts.length
if (retake) {
  const file = '.local/fresh-opening.webm'
  assert.equal(retake.sha, sha(file))
  assert(Number.isFinite(retake.preRoll) && retake.preRoll >= 0)
  openingInput.push('-ss', String(retake.preRoll), '-i', file)
  filters.push(`[${picture}][${inserts.length + 1}:v]overlay=eof_action=repeat:enable='lt(t,21.5)'[edited]`)
  picture = 'edited'
}
filters.push(
  `[${picture}]pad=1920:1080:0:0:0x211210,ass=.local/titles.ass,tpad=stop_mode=clone:stop_duration=3[out]`,
)
ff([
  '-ss',
  String(preRoll),
  '-i',
  raw,
  ...inserts.flatMap(({ file }) => ['-i', file]),
  ...openingInput,
  '-filter_complex',
  filters.join(';'),
  '-map',
  '[out]',
  '-t',
  '180',
  '-an',
  '-c:v',
  'libx264',
  '-threads',
  '4',
  '-preset',
  'veryfast',
  '-crf',
  '19',
  '-pix_fmt',
  'yuv420p',
  '-movflags',
  '+faststart',
  'submission/TierPact-rehearsal.mp4',
])
writeScript()
for (const t of [4, 26, 48, 57, 94, 104, 140, 159, 166, 176])
  ff([
    '-ss',
    String(t),
    '-i',
    'submission/TierPact-rehearsal.mp4',
    '-vf',
    'scale=960:540',
    '-frames:v',
    '1',
    '.local/frame-' + t + '.png',
  ])
copyFileSync('submission/captions.srt', '.local/recordings/rehearsal.srt')
