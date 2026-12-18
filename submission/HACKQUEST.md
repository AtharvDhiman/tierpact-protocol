# HackQuest entry draft

Solo registration confirmed on 18 December 2026. Project submission is still pending. These are proposed answers for the [BNB Privacy Hackathon](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon). The signed-in submission form requires a project listing, prize track and four URLs. The [Zama track](https://www.zama.org/post/zama-developer-program-mainnet-season-6-build-confidential-finance-on-bnb-chain) requires a functioning public testnet deployment and a live website. Both BSC testnet rounds have settled. The four submission links are listed below.

| Field | Draft response |
| --- | --- |
| Project | TierPact |
| Slug | tierpact-protocol |
| Tagline | Buy together. Keep budgets private. |
| Prize track | Zama — Confidential Onchain Finance |
| Custom Track | Zama |
| Network | BNB Smart Chain testnet, chain 97. Local rehearsal on 31337. |
| Test asset | TierPact Test USD (tpUSD), a capped ERC-7984 test token with six decimals and no monetary value |
| Team and contact | Solo submission. Contact details belong in the signed-in form. |
| One-line description | Three competing startups pool compute orders at one rate without sharing their quantities or price ceilings with a coordinator. |
| Project description | Use the [100-word](PITCH.md#100-words) or [250-word](PITCH.md#250-words) version according to the form limit. |
| Stack | Solidity, Zama FHEVM and SDK, OpenZeppelin ERC-7984, ethers, TypeScript, React, Vite, Hardhat, Playwright |

## What problem does it solve?

Shared procurement can reveal a buyer's expected growth and willingness to pay. A vendor needs enough committed volume to justify a discount. TierPact tests whether encrypted orders can support that decision without a coordinator collecting the underlying budget sheet.

## How does it work?

A buyer encrypts a quantity and a ceiling. The vault counts only orders whose actual deposit covers the entire commitment. It checks each price independently and chooses the lowest qualifying tier. Each included buyer gets the full order and any excess deposit back. An excluded buyer can withdraw the entire amount received by the vault.

A buyer can decrypt their receipt. The seller can decrypt final proceeds and the outcome of individual redemption attempts. The vault allows public decryption of the final tier and checks the signed result. Public chain history reveals participants, timings and attempts. The public record alone cannot confirm private payment amounts.

## What did you build during the event?

The original implementation includes a factory, round vaults, capped test token, pricing oracle, SDK adapters, browser app, receipt viewer, contract tests and replay tooling. The [pitch](PITCH.md) maps judging criteria to code and limitations. The [comparison and pilot](../docs/differentiation.md) describe related work and a proposed vendor trial.

## How can a judge evaluate it?

1. Open [TierPact](https://tierpact-protocol.vercel.app/) or the [GitHub Pages mirror](https://atharvdhiman.github.io/tierpact-protocol/). Select **Try the demo** to see the 99-credit example. The lab uses synthetic orders and requires no wallet.
2. Inspect C’s refund at 99. Select **Try 99 → 100**. Find the updated price, open A’s receipt and check the 80 tpUSD refund.
3. Switch to **99 credits**. Set the ceilings of A and B to 8. Every deposit becomes refundable because the group cannot reach 100.
4. Open [round 0](https://tierpact-protocol.vercel.app/verify/0) and [round 1](https://tierpact-protocol.vercel.app/verify/1). Compare the verified tiers of 10 and 8 tpUSD and inspect the 17 public events per round. The public proofs confirm the final prices. The authorized buyers checked the private refunds.
5. Run the local contract tests to inspect authorization, funding, recovery and settlement. The local harness uses cleartext. Run `npm run verify:bsc` for an independent read-only check on chain 97.

## What remains?

Check the screenshots, video and public links before submitting the solo entry on HackQuest. The simulated credits do not provide real compute. Independent security review, commercial validation and delivery guarantees remain open.

## Submission links

| Required link | Status |
| --- | --- |
| Codebase URL | [GitHub](https://github.com/AtharvDhiman/tierpact-protocol) |
| App website URL | [TierPact on Vercel](https://tierpact-protocol.vercel.app/) |
| URL of your X post introducing the product | [First post of the full thread](https://x.com/zordan_gam28004/status/2133920708283785502) |
| Video pitch URL | [Watch the captioned video](https://atharvdhiman.github.io/tierpact-protocol/watch/) |

**Separate network evidence.** The [deployment manifest](../deployments/97.json) identifies the contracts and the [testnet factory](https://testnet.bscscan.com/address/0xB8Afee8fc4155401B77f543c8a5FC04A5B389cC2). Reconcile this draft against the final evidence before submission.

The published deadline is 15 January 2027 at 23:59 UTC, equivalent to 16 January 2027 at 05:29 IST. Checked on 18 December 2026.
