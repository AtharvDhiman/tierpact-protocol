// Prepare an isolated upload of the checksummed web build. No credentials or CLI calls.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import assert from 'node:assert/strict'

const out = '.local/vercel-staging/tierpact-protocol'
const assets = JSON.parse(readFileSync('evidence/assets.json', 'utf8'))
const files = Object.keys(assets).filter((file) => !['_headers', '_redirects'].includes(file))
mkdirSync(out + '/public', { recursive: true })
for (const path of readdirSync(out, { recursive: true })) {
  const file = path.replaceAll('\\', '/')
  if (!statSync(out + '/' + file).isFile() || file.startsWith('.vercel/')) continue
  assert(
    ['vercel.json', '.gitignore'].includes(file) ||
      (file.startsWith('public/') && files.includes(file.slice(7))),
    'Unexpected file. Stage in a fresh directory before deploying: ' + file,
  )
}
for (const file of files) {
  assert(
    /^(?:(?:assets|zama|finance|deployments)\/[\w.-]+|brand\.svg|index\.html|testing\.html|LICENSE|third-party\.txt)$/.test(
      file,
    ),
  )
  const bytes = readFileSync('dist/' + file)
  assert.equal(createHash('sha256').update(bytes).digest('hex'), assets[file].sha256)
  const path = out + '/public/' + file
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, bytes)
}
const headers = readFileSync('dist/_headers', 'utf8')
  .split('\n')
  .slice(1, 6)
  .map((s) => {
    const [key, value] = s.trim().split(/: (.*)/)
    assert(key && value)
    return { key, value }
  })
const cache = (source, value) => ({ source, headers: [{ key: 'Cache-Control', value }] })
const config = {
  framework: null,
  buildCommand: null,
  installCommand: null,
  outputDirectory: 'public',
  headers: [
    { source: '/(.*)', headers },
    cache('/assets/(.*)', 'public, max-age=31536000, immutable'),
    cache('/deployments/(.*)', 'no-store'),
    cache('/finance/(.*)', 'public, max-age=3600, must-revalidate'),
  ],
  rewrites: ['/rounds/:path*', '/verify/:path*', '/orders'].map((source) => ({
    source,
    destination: '/index.html',
  })),
}
writeFileSync(out + '/vercel.json', JSON.stringify(config, null, 2) + '\n')
console.log(files.length, 'verified public files prepared in', out)
