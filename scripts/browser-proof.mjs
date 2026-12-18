// Optional network check. Requires npm run compile and Playwright Chromium.
import { build, preview } from 'vite'
import { chromium } from '@playwright/test'
import { resolve } from 'node:path'
import { writeFileSync } from 'node:fs'
const outDir = resolve('.local/browser-proof')
const config = {
  configFile: resolve('vite.config.mts'),
  logLevel: 'error',
  build: {
    outDir,
    rollupOptions: { input: resolve('scripts/bsc-browser.ts'), output: { entryFileNames: 'probe.js' } },
  },
}
await build(config)
writeFileSync(
  resolve(outDir, 'index.html'),
  '<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><body><script type="module" src="/probe.js"></script></body>',
)
const server = await preview({ ...config, preview: { host: '127.0.0.1', port: 4579, strictPort: true } })
let browser
try {
  browser = await chromium.launch()
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (err) => errors.push(err.name))
  page.on('requestfailed', (r) => errors.push('Failed request • ' + new URL(r.url()).hostname))
  page.on('console', (msg) => {
    if (msg.type() === 'error' && /Content Security Policy|CORS/i.test(msg.text()))
      errors.push(msg.text().split(' ').slice(0, 6).join(' ').split('?')[0])
  })
  const response = await page.goto('http://127.0.0.1:4579')
  if (!response.headers()['content-security-policy']) throw Error('Missing Content Security Policy')
  await page.waitForFunction(() => document.body.dataset.result !== undefined, undefined, { timeout: 240000 })
  const result = JSON.parse(await page.locator('body').getAttribute('data-result'))
  const report = {
    checkedAt: new Date().toISOString(),
    browser: 'Chromium ' + browser.version(),
    worker: 'required',
    ...result,
  }
  console.log(report, errors)
  writeFileSync('evidence/browser-proof.json', JSON.stringify(report, null, 2) + '\n')
  if (!result.success) process.exitCode = 1
} finally {
  await browser?.close()
  await server.close()
}
