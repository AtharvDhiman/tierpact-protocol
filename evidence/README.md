# Evidence by environment

## Local, chain 31337

The [local report](local.json) summarizes a clean Windows install and the integrated check. All 20 Node tests, 21 Hardhat tests and 17 browser tests passed in both the workspace and an isolated install. The new checks cover deployment assets, touch input, keyboard tier inspection, color themes, buyer coins, drag and keyboard rotation of the [3D model](../submission/screenshots/3d-view.png), touch controls, orbital guides and the [synthetic deposit split](../submission/screenshots/deposit-flow.png). The calculator performed 2,500 reproducible comparisons. The Solidity suite ran the two independent showcases, a seeded subset, deadline boundaries, stalled recovery, zero and partial transfers, ACL isolation, proof binding, repeated payments and spend exhaustion. [Contract measurements](contracts.json) distinguish gas and HCU estimates from public limits. [Compiler metadata](compiler.json) records sizes and immutable reference ranges. Recompiling the standard JSON from the compiler archive reproduced the complete creation and runtime bytecode of RoundFactory, RoundVault and TierPactUSD. The [browser assets](assets.json) have SHA-256 checksums.

A separate production preview opened both public BSC rows without a wallet. Round 1 displayed 17 events, including four payout attempts. Filtering and layout were checked at 320, 360, 390, 768, 1024 and 1440 pixels. The redesigned lab also passed layout checks at 31 widths from 320 to 1920 pixels. See the [mobile lab](../submission/screenshots/mobile-explore.png), [light theme](../submission/screenshots/light.png), [testnet index](../submission/screenshots/verification.png) and [public receipt view](../submission/screenshots/public-dark.png).

The additional project-site build passed a separate browser check covering a subdirectory deployment, mobile calculator, deep-link refresh, encryption worker, 180-second video metadata and playback. The site was tested on loopback.

The [three-minute recording](../submission/TierPact-rehearsal.mp4) was captured in Chromium with the actual app, separate public testnet receipt stills and a cleartext development host. It shows synthetic orders, Buyer A receiving 80, a one-credit debit, seller check-in, the 9,592-prime demo job and a separate recovery of 200. The H.264 cut has embedded captions and no audio. Frames were inspected at 4, 26, 48, 57, 94, 104, 140, 159, 166 and 176 seconds. The record includes no real commercial inputs.

## Public testnet, chain 97

Read-only network calls confirmed the chain and public token metadata. [Node preflight](bsc-preflight.json) and [Chromium input check](browser-proof.json) obtained genuine testnet input proofs through Zama. Each used synthetic values and saved the size and handle count only. The browser proof ran in an isolated entry with production CSP. These results do not demonstrate an on-chain order, wallet authorization or settlement.

The dedicated seller received 0.1 tBNB and distributed 0.005 to each of three test identities. Their 44 confirmed project transactions consumed 0.0030827264 tBNB in gas. This total excludes the external faucet transaction and excludes the transfer amounts. No real currency was spent. The [public receipt list](bsc-receipts.json) includes every project hash, link, block, fee, deployment argument and the scope of permission checks. The [manifest](../deployments/97.json) includes creation blocks and code hashes.

| Disclosed scenario | Public tier proof | Verified events | Controlled test outcome |
| --- | --- | ---: | --- |
| 99 requested | [10 tpUSD](https://testnet.bscscan.com/tx/0xa44c44952737e03e399b45f69dd382ea45e5bda75c4d2b37b55eacbefa2690e4) | 17 | 75 filled, 750 seller, 192 refunded |
| 100 requested | [8 tpUSD](https://testnet.bscscan.com/tx/0x94c70440b649811f3e9f7bffddcefec48667ae646f1e12f10b1a349a4814b827) | 17 | 100 filled, 800 seller, 150 refunded |

**Public checks.** `npm run verify:bsc` [replayed](bsc-verified.json) the factory and vault events, canonical receipts, public tier proofs and transfer attempts. `npm run report:bsc` repeated the checks through another chain 97 endpoint and compared creation data with local artifacts. It checked 217 permission flags per round for the final receipt, proceeds, redemption and tier fields. A handle can occur in multiple fields. The count measures assertions. It covers the roles listed in the report. Explorer source verification was not submitted. The standard JSON archive and [compiler settings](compiler.json) enable independent builds. An isolated checkout without a journal or wallets reproduced the same fee total from the 44 public hashes. At block 148960423 the four original test accounts together retained 0.0969172736 tBNB.

**Authorized checks.** The Node SDK submitted six encrypted orders using the real Zama protocol. The two showcases passed the private escrow, allocation, payout, seller and closing balance assertions. Each included a one-credit redemption, confirmation by the buyer and seller, and one check-in. The declared test scenarios explain the totals above. No private decryption result was written to the evidence logs. Public replay alone cannot determine hidden amounts. Live browser signing was not exercised.

## Release

The [release checklist](../submission/READY.md) tracks the four links and submission status. On 18 December 2026 the public chain check passed again, and Chromium obtained a fresh encryption proof on chain 97 without signing a transaction. The submission gate returns nonzero until all four links are publicly accessible and chain verification passes. Use [the reproduction guide](../docs/testing.md) to repeat any local test.
