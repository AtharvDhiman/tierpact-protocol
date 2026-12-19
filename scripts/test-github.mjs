import { preview } from 'vite'
import { chromium } from '@playwright/test'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
const base = '/tierpact-protocol/'
const server = await preview({
  configFile: false,
  base,
  build: { outDir: resolve('release/github') },
  preview: { host: '127.0.0.1', port: 4296, strictPort: true },
})
const url = 'http://127.0.0.1:4296' + base
const browser = await chromium.launch()
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const errors = []
  const manifest = 'deployments/97.json'
  const deployed = existsSync(manifest)
  assert.equal(existsSync('release/github/' + manifest), deployed, 'Rebuild project site for this manifest')
  if (deployed) {
    const file = await p.request.get(url + manifest, { maxRedirects: 0 })
    assert.equal(file.status(), 200)
    assert.match(file.headers()['content-type'], /application\/json/)
    assert.deepEqual(await file.body(), readFileSync(manifest), 'Stale project site manifest')
    assert.equal((await file.json()).chainId, 97)
  }
  // Exercise the offline fallback and worker in both builds. Public RPC replay belongs to verify:bsc.
  const origin = new URL(url).origin
  await p.route(
    (u) => /^https?:$/.test(u.protocol) && u.origin !== origin,
    (route) => {
      errors.push('Unexpected external request to ' + new URL(route.request().url()).origin)
      return route.abort('internetdisconnected')
    },
  )
  let requestedManifest = false
  await p.route(url + manifest, (route) => {
    requestedManifest = true
    return route.fulfill({ json: null })
  })
  p.on('pageerror', (err) => errors.push(err.name))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 90))
  })
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(new URL(r.url()).pathname)
  })
  await p.goto(url)
  await p.getByRole('link', { name: 'Explore the proof' }).click()
  assert.equal(p.url(), url + '#/verify/guide')
  await p.reload()
  await p.getByRole('button', { name: 'Buyer C', exact: true }).click()
  await p.getByRole('region', { name: 'Visible fields' }).getByText('192 tpUSD').waitFor()
  assert.equal(requestedManifest, false, 'Guide must not fetch a deployment')
  assert.equal(await p.locator('.guide-report a').getAttribute('href'), base + 'testing.html')
  if (deployed && existsSync('evidence/bsc-verified.json')) {
    assert.equal(await p.locator('.guide-record a[href="#/verify/1"]').count(), 1)
  }
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await p.goto(url)
  await p.getByText('Try 99 → 100').click()
  assert.equal(await p.getByTestId('price').textContent(), '8')
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await p.getByText('Verify on testnet').click()
  assert.equal(p.url(), url + '#/verify')
  await p.getByText(/No BSC testnet manifest/).waitFor()
  assert.equal(requestedManifest, deployed, 'Unexpected project site manifest lookup')
  await p.reload()
  await p.getByRole('heading', { name: 'Verify a round' }).waitFor()
  await p.getByText(/No BSC testnet manifest/).waitFor()
  await p.getByText('Check browser encryption').click()
  await p.getByText(/worker and WASM available/).waitFor()
  await p.getByRole('link', { name: 'Test report', exact: true }).click()
  assert.equal(p.url(), url + 'testing.html')
  await p.getByRole('heading', { name: 'MetaMask round 2' }).waitFor()
  assert.equal(await p.locator('a[href^="https://testnet.bscscan.com/tx/"]').count(), 11)
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await p.goto(url)
  if (existsSync('release/github/watch/index.html')) {
    await p.getByText('Watch walkthrough').click()
    await p.waitForFunction(() => document.querySelector('video')?.duration === 180)
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await p.locator('video').evaluate(async (v) => {
      v.currentTime = 103
      v.muted = true
      await v.play()
    })
    await p.waitForFunction(() => document.querySelector('video')?.currentTime > 103.25)
    await p.getByText('Try 99 → 100').click()
    await p.getByTestId('price').waitFor()
  }
  assert.deepEqual(errors, [])
  console.log(
    'PASS · project subdirectory, calculator, mobile layout, deep links, worker and available video playback.',
    deployed ? 'Served chain 97 manifest matches source.' : 'Local build without deployment.',
  )
} finally {
  await browser.close()
  await server.close()
}
