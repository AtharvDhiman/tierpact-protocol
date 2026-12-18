import { readFileSync, writeFileSync, statSync, readdirSync, mkdirSync, existsSync } from 'node:fs'
import { zipSync, unzipSync } from 'fflate'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const sha = (data) => createHash('sha256').update(data).digest('hex')
const required = [
  'README.md',
  'LICENSE',
  'THIRD_PARTY.md',
  'BUILD_STATE.md',
  'package-lock.json',
  'package.json',
  'tsconfig.json',
  'playwright.config.ts',
  'biome.json',
  'hardhat.config.cjs',
  'vite.config.mts',
  'vercel.json',
  '.gitignore',
  '.gitattributes',
  '.env.example',
]
const dirs = [
  'apps',
  'contracts',
  'packages',
  'scripts',
  'deployments',
  'docs',
  'evidence',
  'submission',
  'tests',
  '.github',
]
const entries = (dir) =>
  readdirSync(dir, { recursive: true })
    .map((f) => dir + '/' + f.replaceAll('\\', '/'))
    .filter((f) => statSync(f).isFile())
    .sort()
const source = [
  ...required,
  ...dirs
    .flatMap(entries)
    .filter(
      (f) =>
        !f.includes('/node_modules/') &&
        !f.includes('/public/zama/') &&
        !f.includes('/public/deployments/') &&
        f !== 'packages/sdk/abi.ts' &&
        /\.(ts|tsx|json|js|mjs|cjs|md|css|svg|sol|png|webp|woff2|yml|ps1|srt|mp4|html)$|\/_(headers|redirects)$|-OFL\.txt$/.test(
          f,
        ),
    ),
]
for (const f of [
  'submission/READY.md',
  'submission/NARRATION.md',
  'submission/TierPact-rehearsal.mp4',
  'evidence/local.json',
  'docs/privacy.md',
  'contracts/RoundVault.sol',
])
  assert(source.includes(f), f + ' missing')
const summary = JSON.parse(readFileSync('evidence/assets.json'))
const assets = entries('dist')
assert.equal(assets.length, Object.keys(summary).length)
for (const f of assets) assert.equal(sha(readFileSync(f)), summary[f.slice(5)].sha256, 'Rebuild changed dist')
const hashes = []
mkdirSync('release', { recursive: true })
function archive(name, files, transform) {
  const contents = {}
  for (const file of files) {
    const path = transform(file)
    assert(
      !/^(?:\/|[A-Z]:)|\.\.|(?:^|\/)(?:\.local|node_modules|\.git(?:\/|$)|\.env(?!\.example)|cache|artifacts|test-results)|\.(?:key|pem|log|keystore|dpapi)$/.test(
        path,
      ),
      path,
    )
    const data = readFileSync(file)
    if (!/\.(?:png|webp|mp4|woff2|wasm)$/.test(file)) {
      const text = data.toString('utf8')
      assert(
        !/(?:-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----|Bearer [A-Za-z0-9_-]{28,}|(?:TP_KEYSTORE_PASSWORD|PRIVATE_KEY)\s*=\s*["']?[A-Za-z0-9+/]{16,}|(?:seed phrase|mnemonic)\s*[:=]\s*["']?([a-z]{3,9} ){11})/i.test(
          text,
        ),
        'Sensitive material suspected in ' + file,
      )
    }
    contents[path] = new Uint8Array(data)
  }
  const zip = zipSync(contents, { level: 6, mtime: new Date(2026, 11, 17) })
  const extracted = unzipSync(zip)
  for (const [file, data] of Object.entries(contents)) assert.equal(sha(extracted[file]), sha(data))
  writeFileSync('release/' + name, zip)
  hashes.push(sha(zip) + '  ' + name)
  console.log(name, files.length, 'files', zip.length, 'bytes checked')
}
archive('tierpact-protocol.zip', source, (x) => 'tierpact-protocol/' + x)
archive('tierpact-pages.zip', assets, (x) => x.slice(5))
archive(
  'tierpact-solc.zip',
  ['RoundVault', 'RoundFactory', 'TierPactUSD'].map((n) => '.local/verification/' + n + '.json'),
  (x) => x.split('/').at(-1),
)
const github = 'tierpact-github-pages.zip'
if (existsSync('release/' + github)) {
  const zip = readFileSync('release/' + github)
  const entries = unzipSync(zip)
  for (const [file, data] of Object.entries(entries)) {
    assert(!file.includes('..') && !file.startsWith('/') && !file.includes(':'), 'Invalid public path')
    assert.equal(sha(data), sha(readFileSync('release/github/' + file)), 'Stale project site content')
  }
  assert.equal(!!entries['deployments/97.json'], existsSync('deployments/97.json'), 'Rebuild the GitHub site')
  if (entries['deployments/97.json']) {
    assert.equal(
      sha(entries['deployments/97.json']),
      sha(readFileSync('deployments/97.json')),
      'Stale manifest',
    )
  }
  hashes.push(sha(zip) + '  ' + github)
}
writeFileSync('release/SHA256SUMS.txt', hashes.join('\n') + '\n')
console.log(
  existsSync('deployments/97.json')
    ? 'Run npm run check:submission for independent gates'
    : 'Local package only. Chain 97 deployment pending.',
)
