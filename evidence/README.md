# Evidence by environment

## Local, chain 31337

All 69 local tests passed on Windows. A connection to the local preview failed before one mobile page loaded during the clean run. The entire browser suite passed on rerun. See the [local report](local.json) for the environment. The 24 browser tests cover the [guide](../submission/screenshots/guide.png), role-dependent receipt fields, seller economics, no-sale refunds, the wallet pause, the [static report](https://atharvdhiman.github.io/tierpact-protocol/testing.html), the landing menu, pointer-controlled hand, reduced motion, sample orders, keyboard navigation, [3D price tiers](../submission/screenshots/3d-view.png), [deposit split](../submission/screenshots/deposit-flow.png) and two local contract flows. The 24 Node tests cover the paired proof records, pricing and the SDK, including rate-limited log queries, archived receipt replay, event emitters and canonical block checks. The calculator performed 2,500 reproducible comparisons. The 21 Hardhat tests covered the two independent showcases, a seeded subset, deadline boundaries, stalled recovery, zero and partial transfers, ACL isolation, proof binding, repeated payments and spend exhaustion. [Contract measurements](contracts.json) distinguish gas and HCU estimates from public limits. [Compiler metadata](compiler.json) records sizes and immutable reference ranges. Recompiling the standard JSON from the compiler archive reproduced the complete creation and runtime bytecode of RoundFactory, RoundVault and TierPactUSD. The [browser assets](assets.json) have SHA-256 checksums.

A separate production preview opened both public BSC rows without a wallet. Round 1 displayed 17 events, including four payout attempts. See the [mobile lab](../submission/screenshots/mobile-explore.png), [light theme](../submission/screenshots/light.png), [testnet index](../submission/screenshots/verification.png) and [public receipt view](../submission/screenshots/public-dark.png).

The additional project-site build passed a separate browser check covering a subdirectory deployment, mobile calculator, deep-link refresh, encryption worker, 180-second video metadata and playback. This loopback check deliberately intercepts the manifest to test the unavailable state.

The [three-minute recording](../submission/TierPact-rehearsal.mp4) was captured in Chromium with the actual app, separate public testnet receipt stills and a cleartext development host. It shows synthetic orders, Buyer A receiving 80, a one-credit debit, seller check-in, the 9,592-prime demo job and a separate recovery of 200. The H.264 cut has embedded captions and no audio. The record includes no real commercial inputs.

## Public testnet, chain 97

Read-only network calls confirmed the chain and public token metadata. [Node preflight](bsc-preflight.json) and [Chromium input check](browser-proof.json) obtained genuine testnet input proofs through Zama. Each used synthetic values and saved the size and handle count only. The browser proof ran in an isolated entry with production CSP. These results do not demonstrate an on-chain order, wallet authorization or settlement.

The dedicated seller received 0.1 tBNB and distributed 0.005 to each of three test identities. Their 44 confirmed project transactions consumed 0.0030827264 tBNB in gas. This total excludes the external faucet transaction and excludes the transfer amounts. No real currency was spent. The [public receipt list](bsc-receipts.json) includes every project hash, link, block, fee, deployment argument and the scope of permission checks. The [manifest](../deployments/97.json) includes creation blocks and code hashes.

| Disclosed scenario | Public tier proof | Verified events | Controlled test outcome |
| --- | --- | ---: | --- |
| 99 requested | [10 tpUSD](https://testnet.bscscan.com/tx/0xa44c44952737e03e399b45f69dd382ea45e5bda75c4d2b37b55eacbefa2690e4) | 17 | 75 filled, 750 seller, 192 refunded |
| 100 requested | [8 tpUSD](https://testnet.bscscan.com/tx/0x94c70440b649811f3e9f7bffddcefec48667ae646f1e12f10b1a349a4814b827) | 17 | 100 filled, 800 seller, 150 refunded |

**Public checks.** `npm run verify:bsc` [replayed](bsc-verified.json) the factory and vault events, canonical receipts, public tier proofs and transfer attempts. `npm run report:bsc` repeated the checks through another chain 97 endpoint and compared creation data with local artifacts. It checked 217 permission flags per round for the final receipt, proceeds, redemption and tier fields. A handle can occur in multiple fields. The count measures assertions. It covers the roles listed in the report. An isolated checkout without a journal or wallets reproduced the same fee total from the 44 public hashes. At block 148960423 the four original test accounts together retained 0.0969172736 tBNB.

**Source verification.** After submitting each contract, we checked its [BscScan Code tab](../docs/network.md#verified-contracts-on-bscscan). All four showed **Exact Match**. The [manual verification record](bsc-source.json) links each address to its public source, [compiler input hash](compiler.json) and [deployed runtime hash](../deployments/97.json).

**Authorized checks.** The Node SDK submitted six encrypted orders using the real Zama protocol. The two showcases passed the private escrow, allocation, payout, seller and closing balance assertions. Each included a one-credit redemption, confirmation by the buyer and seller, and one check-in. The declared test scenarios explain the totals above. No private decryption result was written to the evidence logs. Public replay alone cannot determine hidden amounts.

**MetaMask.** [Round 2](metamask-round-2.md) used two dedicated test accounts, a local production build and live BSC Testnet contracts. All 11 transactions succeeded, including the price proof, both withdrawals, redemption and merchant check-in. MetaMask flagged the Vercel origin, and we cancelled that connection. Keep it disconnected pending review. [Round 2 on Verify](https://atharvdhiman.github.io/tierpact-protocol/#/verify/2) replays 11 public events from nine factory and vault transactions. The report also links the two token transactions.

## Release

The [CI workflow](../.github/workflows/check.yml) runs the integrated checks on Ubuntu. Test the [Vercel app](https://tierpact-protocol.vercel.app/), [GitHub Pages mirror](https://atharvdhiman.github.io/tierpact-protocol/), [video](https://atharvdhiman.github.io/tierpact-protocol/watch/) and [captions](https://atharvdhiman.github.io/tierpact-protocol/watch/captions.vtt) after a release. Confirm that seeking works and that the runtime is 180 seconds.

All six posts of the [X thread](https://x.com/zordan_gam28004/status/2133920708283785502) were visible without signing in. The first post links to the live app. The sixth links to the walkthrough and public code.

The [release checklist](../submission/READY.md) tracks the four links and submission status. On 18 December 2026 the public chain check passed again, and Chromium obtained a fresh encryption proof on chain 97 without signing a transaction. The submission gate returns nonzero until all four links are publicly accessible and chain verification passes. Use [the reproduction guide](../docs/testing.md) to repeat any local test.
