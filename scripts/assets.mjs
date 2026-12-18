import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const files = readdirSync('dist', { recursive: true })
  .filter((f) => statSync('dist/' + f).isFile())
  .sort()
const summary = {}
for (const path of files) {
  const body = readFileSync('dist/' + path)
  if (body.length > 25 * 1024 * 1024) throw Error('Pages per-asset limit exceeded by ' + path)
  if (
    /(?:["']?private_?key["']?\s*[:=]\s*["']?(?:0x)?[a-f\d]{64}|BEGIN (?:[A-Z]+ )?PRIVATE KEY|Bearer [\w-]{25,}|\/__rehearsal)/i.test(
      body.toString('utf8'),
    )
  )
    throw Error('Review asset ' + path)
  summary[path.replaceAll('\\', '/')] = {
    bytes: body.length,
    sha256: createHash('sha256').update(body).digest('hex'),
  }
}
writeFileSync('evidence/assets.json', JSON.stringify(summary, null, 2) + '\n')
console.log(
  files.length,
  'static assets. Largest',
  Math.max(...Object.values(summary).map((f) => f.bytes)),
  'bytes.',
)
