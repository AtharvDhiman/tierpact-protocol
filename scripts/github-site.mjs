// Offline preparation only. This command never connects to GitHub.
import { copyFileSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { zipSync } from 'fflate'
const dir = 'release/github/'
const rules = readFileSync(dir + '_headers', 'utf8').match(/Content-Security-Policy: (.*)/)[1]
const meta =
  '<meta http-equiv="Content-Security-Policy" content="' +
  rules.replace(/; frame-ancestors [^;]+/, '') +
  '"><meta name="referrer" content="no-referrer">'
const index = readFileSync(dir + 'index.html', 'utf8')
if (!index.includes('/tierpact-protocol/assets/')) throw Error('Wrong site base path')
writeFileSync(dir + 'index.html', index.replace('<head>', '<head>' + meta))
writeFileSync(dir + '.nojekyll', '')
// The mirror uses a different base path than the production Vercel site.
copyFileSync('vercel.json', dir + 'vercel.json')
if (process.env.TP_OMIT_VIDEO !== '1') {
  mkdirSync(dir + 'watch', { recursive: true })
  for (const name of ['TierPact-rehearsal.mp4', 'thumbnail.png'])
    copyFileSync('submission/' + name, dir + 'watch/' + name)
  const vtt =
    'WEBVTT\n\n' + readFileSync('submission/captions.srt', 'utf8').replace(/(\d+:\d+:\d+),(\d+)/g, '$1.$2')
  writeFileSync(dir + 'watch/captions.vtt', vtt)
  writeFileSync(
    dir + 'watch/index.html',
    `<!doctype html>
 <html lang="en"><head><meta charset="utf-8">${meta}
 <meta name="viewport" content="width=device-width,initial-scale=1">
 <title>TierPact · Three-minute walkthrough</title><link rel="icon" href="../brand.svg">
 <style>
 *{box-sizing:border-box} @font-face{font-family:InterTight;src:url(../finance/intertight.woff2) format('woff2');font-weight:400 900;font-display:swap}body{font:16px/1.55 InterTight,sans-serif;margin:0;min-height:100vh;background:#2e1816;color:#efe6d8} main{max-width:1180px;margin:auto;padding:32px 5%}
 a{color:#efbc8b;font-weight:650;text-underline-offset:4px}a:hover{color:#fff9ee}.brand{display:inline-flex;align-items:center;gap:10px;text-decoration:none;font-size:24px;letter-spacing:-.06em;font-weight:500;color:#efe6d8}
 h1{font-weight:400;font-size:clamp(30px,5vw,50px);letter-spacing:-.055em;line-height:1.1;margin:30px 0 12px}p{color:#c8b4a8;max-width:780px;margin:10px 0 26px}
 video{display:block;width:100%;aspect-ratio:16/9;border:1px solid #5c3b36;border-radius:3px;box-shadow:0 22px 70px #0006;background:#351b1b}nav{display:flex;flex-wrap:wrap;gap:12px 28px;margin-top:22px}
 </style></head>
 <body><main><a class="brand" href="../"><img width="38" height="38" src="../brand.svg" alt="">tierpact.</a>
 <h1>One more credit changes the price.</h1>
 <p>3 minutes · Silent with captions. The interactive examples use synthetic orders. Private views are demonstrated on a cleartext Hardhat chain. ${vtt.includes('BscScan links show') ? 'The public receipt views show real BSC Testnet transactions.' : 'The local examples do not verify a public settlement.'}</p>
 <video aria-label="TierPact walkthrough" controls playsinline preload="metadata" poster="thumbnail.png" src="TierPact-rehearsal.mp4"><track src="captions.vtt" kind="captions" srclang="en" label="English"></video>
 <nav><a href="../">Try 99 → 100</a><a href="TierPact-rehearsal.mp4">Download MP4</a><a href="captions.vtt">Read captions</a></nav>
 </main></body></html>`,
  )
}
const payload = {}
for (const file of readdirSync(dir, { recursive: true }).sort()) {
  if (!statSync(dir + file).isFile()) continue
  const path = file.replaceAll('\\', '/')
  if (/(^|\/)(?:\.local|\.git|\.env|node_modules)|\.(?:key|pem|keystore|dpapi|log)$/.test(path))
    throw Error('Blocked non-public file')
  const data = readFileSync(dir + file)
  if (data.length > 25 * 1024 * 1024) throw Error('Oversized asset ' + path)
  if (
    /\.(js|json|txt|html)$/.test(path) &&
    /["']?private_?key["']?\s*[:=]\s*["']?(?:0x)?[a-f\d]{64}|__rehearsal|TP_KEYSTORE_PASSWORD|BEGIN (?:[A-Z]+ )?PRIVATE KEY|Bearer [\w-]{25,}/i.test(
      data.toString(),
    )
  )
    throw Error('Review content ' + path)
  payload[path] = new Uint8Array(data)
}
const zip = zipSync(payload, { level: 6, mtime: new Date(2026, 11, 17) })
writeFileSync('release/tierpact-github-pages.zip', zip)
console.log(
  'Project site prepared. No network writes.',
  Object.keys(payload).length,
  'files. SHA-256',
  createHash('sha256').update(zip).digest('hex'),
)
