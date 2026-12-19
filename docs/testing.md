# Reproduce the checks

Use Node 22.19.0, npm 11.6.2 and a current Windows or Linux system with Chromium support. No wallet, paid API, public network access after installation, or global Hardhat installation is required for the local suites. From a clean copy run the following commands.

```sh
npm ci
npx playwright install chromium
npm run check
```

On a minimal Linux runner use `npx playwright install --with-deps chromium` for system libraries. The [CI workflow](../.github/workflows/check.yml) runs this path without secrets. A hosted run is separate from the Windows checks.

| Command | Scope |
| --- | --- |
| `npm run doctor` | Node version, locked packages, preset/contract configuration and browser availability |
| `npm run compile` | Hardhat with local solc-js, standard input JSON, runtime hashes, browser worker and WASM, generated TS ABI |
| `npm run dev` | Compile and start the Vite app on loopback |
| `npm run rehearsal` | In-process Hardhat contracts plus a separate loopback app on port 4188 |
| `npm run build` | Static web app, bundled notices, content scanning, asset hashes and per-file size checks |
| `npm run preview -- --port 4189` | Serve the production app locally |
| `npm run lint` and `npm run typecheck` | Biome and strict TypeScript. Compile first on a fresh checkout. |
| `npm test` | Pricing, SDK and public proof indexing tests. Compile first. |
| `npm run test:contracts` | Actual vault bytecode under the Zama cleartext test host |
| `npm run test:e2e` | Playwright against a built preview and separate temporary rehearsal, using ports 4196 and 4197. Includes wallet-free guide navigation, role visibility, seller costs, no-sale refunds and recovery. |
| `npm run check` | All local gates in order. Network writes are absent. |
| `npm run build:github` and `npm run test:github` | Optional static project site, replay page, mobile and browser checks on port 4296. No publication. |
| `npm run gas:bsc` | [Read-only seller quote](gas.md) including top-ups for the three dedicated test buyers on chain 97 |
| `npm run preflight:bsc` | Public network, token, fresh block, gas and real Node encryption. Reports nonzero on blocked prerequisites. |
| `node scripts/browser-proof.mjs` | Optional real browser input proof on the test preset with an isolated browser entry and CSP. Compile first. |
| `npm run deploy:bsc` and `npm run demo:bsc` | Read-only dry runs unless explicitly given the write switch. See [network](network.md). |
| `npm run verify:bsc` | Read-only contract and public receipt checks for two deployed rounds |
| `npm run report:bsc` | Replay verified public receipts, check constructor inputs, sum actual fees and sample persistent ACL permissions |
| `npm run capture` | Real local walkthrough and caption encoding. Requires fresh rehearsal and preview servers. |
| `npm run package:submission` | Source, Pages and verification archives with SHA-256 digests. Build first. |
| `npm run check:submission` | Check the four public submission URLs and replay all three BSC Testnet rounds |

The calculator and live client have separate entries. The [randomized comparisons](../tests/core.test.ts) use seed 0x1570aacc and 1,250 samples at each of two scales. They check independent enumeration, conservation, individual bounds and order permutations. Reproduce with `node --import tsx --test tests/core.test.ts`. The contracts have their own [seeded differential test](../tests/contracts/04-economics.js), receipt ACL checks and an explicit partial transfer double. The [network tests](../tests/network.test.ts) check malformed configuration, network mismatch, stale data, account changes, gas caps, runtime hashes and log provenance.

The [UI tests](../tests/ui/app.spec.ts) exercise synthetic controls, receipt masking, mobile sizing, keyboard navigation, account events, wallet rejection, RPC failure and browser encryption readiness. Controlled errors use intercepted requests. The interactive local test uses real deployed Solidity in memory with Zama's cleartext host. The local clock jump and disposable account selector are exclusive to the development server. Its browser bridge accepts same-origin requests only on loopback. It sends synthetic plaintext values locally. Closing the rehearsal resets the entire ledger. Do not enter commercial data.

## Rehearsal and media

1. Start `npm run rehearsal`. Open [local rounds](http://127.0.0.1:4188/rounds) as Seller and create a round. Switch to A, B and C in turn. Each claims the free test allotment once, grants vault access, and submits an order. Use 40 at 10, 35 at 10, and 25 at 8.
2. Switch to Visitor and jump to the deadline. Advance, publish the local proof and inspect the local records. Return to Buyer A, unlock, withdraw 80 and redeem one credit. Unlock again to see 39 remaining. Use Seller to withdraw and check Buyer A's first attempt. The deterministic job counts 9,592 primes no greater than 100,000.
3. To re-record, restart the rehearsal for fresh test balances. Run `npm run build` and `npm run preview -- --port 4189 --strictPort` in a second terminal. With FFmpeg including libass on PATH or FFMPEG set to its executable path, after `npm run verify:bsc`, run `npm run capture -- --require-bsc` in a third. The recording includes public BSC Testnet stills and a separate local walkthrough. It uses synthetic data and no connected browser wallet. It takes at least 181 seconds plus encoding. See the [timed script and audio command](../submission/NARRATION.md).
