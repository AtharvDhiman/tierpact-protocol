import { copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
const notices = ['TierPact · bundled dependency licenses', 'Original project terms are in LICENSE.']
const { packages } = JSON.parse(readFileSync('package-lock.json'))
for (const [dir, entry] of Object.entries(packages)) {
  // npm records the dev flag on a local package, not on its node_modules link.
  const dev = entry.link ? packages[entry.resolved].dev : entry.dev
  if (!dir || dev || !existsSync(dir)) continue
  const name = dir.split('node_modules/').at(-1)
  const file = readdirSync(dir).find((n) => /^licen[cs]e(\.|$)/i.test(n))
  let license
  if (file) license = readFileSync(dir + '/' + file, 'utf8')
  else if (name.startsWith('@openzeppelin/') && entry.license === 'MIT') {
    const { repository } = JSON.parse(readFileSync(dir + '/package.json', 'utf8'))
    const upstream = repository.url.replace(/\.git$/, '') + '/blob/v' + entry.version + '/LICENSE'
    license = upstream + '\n' + readFileSync('docs/openzeppelin-license.md', 'utf8')
  } else throw Error('Missing license for ' + name)
  notices.push(name + ' ' + entry.version + ' · ' + entry.license + '\n' + license.trim())
}
const root = process.argv[2] === 'github' ? 'release/github' : 'dist'
for (const face of ['intertight', 'jetbrainsmono']) {
  notices.push(readFileSync(root + '/finance/' + face + '-OFL.txt', 'utf8').trim())
}
notices.push('The hand video and still are supplied media. They are outside the project MIT license.')
copyFileSync('LICENSE', root + '/LICENSE')
writeFileSync(root + '/third-party.txt', notices.join('\n\n') + '\n')
