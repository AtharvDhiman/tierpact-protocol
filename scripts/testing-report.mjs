// Build a wallet-free report from the same public evidence reviewed on GitHub.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

const repo = 'https://github.com/AtharvDhiman/tierpact-protocol/blob/main/evidence/'
const source = 'metamask-round-2.md'
const output = process.argv[2] === 'github' ? 'release/github' : 'dist'
const sections = readFileSync('evidence/' + source, 'utf8').trim().split(/\r?\n\r?\n/)
assert.equal(sections.length, 10, 'Review the layout of the updated evidence')
const [heading, intro, warning, results, checks, ledger, records, fees, validation, privacy] = sections
assert.equal(heading, '# TierPact · MetaMask round 2')
assert.equal(results, '## Results')
assert.equal(ledger, '## Confirmed transactions')

function escape(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

// Only the two explorer URL types and the sibling evidence file are linkable.
function inline(text) {
  return escape(text)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
      if (url === 'bsc-receipts.json') return `<a href="${repo}${url}">${label}</a>`
      assert(/^https:\/\/testnet\.bscscan\.com\/(?:address\/0x[\da-f]{40}|tx\/0x[\da-f]{64})$/i.test(url))
      return `<a href="${url}">${label}</a>`
    })
}

function table(text, columns) {
  const [head, divider, ...rows] = text.split(/\r?\n/)
  assert.equal(head, '| ' + columns.join(' | ') + ' |')
  assert.equal(divider, '| ' + columns.map(() => '---').join(' | ') + ' |')
  return rows.map((line) => {
    const cells = line.split('|').slice(1, -1).map((cell) => cell.trim())
    assert.equal(cells.length, columns.length)
    return cells
  })
}

const outcomes = table(checks, ['Check', 'Observed result'])
const columns = ['Block', 'Sender', 'Method', 'Events', 'Gas in tBNB']
const txs = table(records, columns)
assert.equal(txs.length, 11)
const hashes = new Set()
let total = 0n
for (const [block, , , , gas] of txs) {
  const link = block.match(/^\[\d+\]\(https:\/\/testnet\.bscscan\.com\/tx\/(0x[\da-f]{64})\)$/)
  assert(link, 'Invalid receipt link')
  hashes.add(link[1])
  assert(/^0\.\d{10}$/.test(gas))
  total += BigInt(gas.slice(2))
}
assert.equal(hashes.size, txs.length)
assert(fees.includes(`The ${txs.length} calls cost **0.${String(total).padStart(10, '0')} tBNB**`))
const date = intro.match(/On (\d{1,2} [A-Za-z]+ \d{4}),/)
assert(date)

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self'; font-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>TierPact · MetaMask round 2 test report</title>
<link rel="icon" href="./brand.svg">
<style>
@font-face{font-family:InterTight;src:url(./finance/intertight.woff2) format('woff2');font-weight:400 900;font-display:swap}
@font-face{font-family:JetBrains;src:url(./finance/jetbrainsmono.woff2) format('woff2');font-display:swap}
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(ellipse 75% 620px at 90% 0,#5d2c20,transparent),#281513;color:#f7eddf;font:17px/1.55 InterTight,sans-serif}
main{width:min(1100px,90%);margin:auto;padding:28px 0 60px}
header,nav,footer{display:flex;align-items:center;flex-wrap:wrap;gap:16px 28px}
header,footer{justify-content:space-between;font-size:15px}
header{border-bottom:1px solid #694338;padding-bottom:22px}
a{color:#ffc18d;text-underline-offset:4px;text-decoration-thickness:1px}
a:hover{color:#fff}a:focus-visible{outline:2px solid #ffd499;outline-offset:4px}
.brand{display:flex;align-items:center;gap:10px;font-size:26px;letter-spacing:-.06em;color:inherit;text-decoration:none}
.eyebrow,th,dt::before,footer span{font:12px/1.6 JetBrains,monospace;letter-spacing:.08em;text-transform:uppercase;color:#efbc8b}
.eyebrow{margin-top:clamp(34px,6vw,76px)}
h1,h2{font-weight:450;letter-spacing:-.055em;line-height:1.08}
h1{font-size:clamp(40px,7vw,84px);margin:12px 0 20px}
h2{font-size:clamp(31px,4vw,46px);margin:56px 0 18px}
p{max-width:78ch;color:#dcc8bb;margin:12px 0}strong{color:#fff0dc;font-weight:600}
aside{padding:18px 22px;background:#48251d;border-left:3px solid #ffb379;border-radius:0 6px 6px 0;margin:24px 0;color:#f7dfcb}
aside strong{color:#ffc18d}nav{font-size:16px}
dl{counter-reset:check;margin:0}
dl div{display:grid;grid-template-columns:minmax(235px,30%) 1fr;gap:6px 24px;border-top:1px solid #5a3831;padding:18px 0}
dt{font-weight:600}dt::before{counter-increment:check;content:counter(check,decimal-leading-zero);margin-right:14px}
dd{margin:0;color:#dcc8bb}
table{width:100%;border-collapse:collapse;margin:18px 0 26px;text-align:left;font-size:15px}
th,td{padding:14px 12px;border-bottom:1px solid #5a3831}
td:first-child,td:last-child{font:14px/1.6 JetBrains,monospace}
th:last-child,td:last-child{text-align:right}td:nth-child(4){color:#dcc8bb}
tbody tr:hover{background:#49261e}
footer{margin-top:48px;padding-top:20px;border-top:1px solid #694338}
@media(max-width:930px){
  table,tbody{display:block}thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  tr{display:block;padding:13px 0;border-top:1px solid #694338}
  td,td:last-child{display:grid;grid-template-columns:100px 1fr;gap:10px;text-align:left;border:none;padding:3px 0;overflow-wrap:anywhere}
  td::before{content:attr(data-label);font:12px/1.8 JetBrains,monospace;color:#efbc8b}
}
@media(max-width:650px){dl div{grid-template-columns:1fr}aside{padding:14px}body{font-size:16px}}
</style>
</head>
<body>
<main>
<header>
  <a class="brand" href="./"><img width="36" height="36" src="./brand.svg" alt="">tierpact.</a>
  <a href="${repo}${source}">View report on GitHub ↗</a>
</header>
<div class="eyebrow">Test report &nbsp; / &nbsp; ${escape(date[1])}</div>
<h1>MetaMask round 2</h1>
<p>${inline(intro)}</p>
<aside aria-label="Wallet safety">${inline(warning)}</aside>
<nav aria-label="Report sections">
  <a href="#results">${outcomes.length} checks</a>
  <a href="#receipts">${txs.length} confirmed transactions</a>
  <a href="#scope">Verification scope</a>
</nav>
<h2 id="results">Results</h2>
<dl>
${outcomes.map(([check, result]) => `<div><dt>${escape(check)}</dt><dd>${inline(result)}</dd></div>`).join('\n')}
</dl>
<h2 id="receipts">Confirmed transactions</h2>
<p>Select a block number to inspect the transaction on BscScan Testnet.</p>
<table aria-labelledby="receipts">
<thead><tr>${columns.map((label) => `<th scope="col">${label}</th>`).join('')}</tr></thead>
<tbody>
${txs.map((row) => `<tr>${row.map((cell, i) => `<td data-label="${columns[i]}">${inline(cell)}</td>`).join('')}</tr>`).join('\n')}
</tbody>
</table>
<p>${inline(fees)}</p>
<h2 id="scope">Verification scope</h2>
<p>${inline(validation)}</p>
<p>${inline(privacy)}</p>
<footer><span>Read only · No wallet required</span><a href="#top">Back to top ↑</a></footer>
</main>
</body>
</html>
`
writeFileSync(output + '/testing.html', html)
console.log('Test report prepared with', txs.length, 'unique BscScan receipts.')
