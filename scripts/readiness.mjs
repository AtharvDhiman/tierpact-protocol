import { existsSync, readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
const links = JSON.parse(readFileSync('submission/links.json'))
let pending = 0
function fail(label, reason) {
  pending++
  console.log('PENDING', label, '·', reason)
}
const seen = new Set()
for (const name of ['repository', 'website', 'x', 'video']) {
  const raw = links[name]
  if (!raw) {
    fail(name, 'no public URL')
    continue
  }
  try {
    const u = new URL(raw)
    if (
      u.protocol !== 'https:' ||
      u.username ||
      u.password ||
      u.port ||
      !/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(u.hostname) ||
      /(^|\.)(example\.(com|org|net)|localhost|internal|invalid|test|local)$/.test(u.hostname) ||
      seen.has(u.href)
    )
      throw Error()
    seen.add(u.href)
    if (name === 'x' && (!/^(www\.)?x\.com$/.test(u.hostname) || !/(status|article)\/\d+/.test(u.pathname)))
      throw Error()
    if (name === 'repository' && u.pathname.split('/').filter(Boolean).length < 2) throw Error()
    const response = await fetch(u, {
      redirect: 'error',
      signal: AbortSignal.timeout(12000),
      credentials: 'omit',
    })
    if (!response.ok) throw Error()
    if (response.headers.get('content-type')?.includes('text/html')) {
      const text = await response.text()
      if (/<title[^>]*>[^<]*(sign in|login|not found|access denied)/i.test(text)) throw Error()
      if (['repository', 'website'].includes(name) && !text.toLowerCase().includes('tierpact')) throw Error()
    } else await response.body?.cancel()
    console.log('REACHABLE', name, u.href)
  } catch {
    fail(name, 'use a direct public HTTPS URL and verify anonymous access')
  }
}
if (!existsSync('deployments/97.json')) fail('Chain 97', 'missing verified deployment manifest')
else {
  const result = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/bsc.ts', 'verify'], {
    stdio: 'inherit',
  })
  if (result.status !== 0) fail('Chain 97', 'public evidence replay failed')
}
console.log(
  'Review repository contents, public access, final video and registration manually before submitting.',
)
if (pending) {
  console.log('Not ready ·', pending, 'open gates')
  process.exitCode = 1
} else console.log('Automated gates passed. No publication or submission was performed.')
