# TierPact

**Buy together. Keep budgets private.** Three competing AI startups can pool compute-credit orders without giving a coordinator a spreadsheet of quantities and spending limits.

**[Explore the proof without a wallet](https://atharvdhiman.github.io/tierpact-protocol/#/verify/guide)** · [Vercel walkthrough](https://tierpact-protocol.vercel.app/verify/guide) · [Screenshot](submission/screenshots/guide.png)

1. Select **Buyer C**. At 99 credits the 8 tpUSD tier falls one credit short. C can reclaim all 192 tpUSD.
2. Select **100 credits**. C buys 25, the price falls from 10 to 8 and A and B spend 150 less together. Switch to **Seller** to see why the seller receives 50 more. Try **No sale** for a full refund.
3. Select **See testnet proof**. Open either BscScan transaction or replay its public history. The two vaults prove their prices. The orders and role views in this walkthrough are disclosed examples.

[Try the 99 → 100 demo](https://tierpact-protocol.vercel.app/) · [GitHub Pages mirror](https://atharvdhiman.github.io/tierpact-protocol/) · [Watch the three-minute video](https://atharvdhiman.github.io/tierpact-protocol/watch/) · [Verify a round](https://tierpact-protocol.vercel.app/verify) · [Read the X thread](https://x.com/zordan_gam28004/status/2133920708283785502) · [Run locally](#try-the-99--100-demo) · [Inspect evidence](evidence/README.md) · [Public release status](submission/READY.md)

[TierPact on HackQuest](https://www.hackquest.io/projects/TierPact) · Submitted solo to the BNB Privacy Hackathon on 18 December 2026 in **Zama — Confidential Onchain Finance**. [Submission details and gallery](submission/READY.md#solo-entry)

**Deployed on BSC Testnet, 17 December 2026.** The [round factory](https://testnet.bscscan.com/address/0xB8Afee8fc4155401B77f543c8a5FC04A5B389cC2) uses [TierPact Test USD](https://testnet.bscscan.com/address/0x81F5c8Eb4A2cdE26047d54A465bf86fAD5eB32a7) (tpUSD), a six-decimal confidential test asset. On the live site, open the menu and choose **Verify** to check public activity without a wallet. The interactive lab uses disclosed example orders. Test tokens and vouchers have no monetary value.

**Testnet results** · [99 requested, tier 10](https://testnet.bscscan.com/tx/0xa44c44952737e03e399b45f69dd382ea45e5bda75c4d2b37b55eacbefa2690e4) · [100 requested, tier 8](https://testnet.bscscan.com/tx/0x94c70440b649811f3e9f7bffddcefec48667ae646f1e12f10b1a349a4814b827) · [Receipt replay](evidence/bsc-verified.json) · [Gas and permissions](evidence/bsc-receipts.json)

BscScan shows an **Exact Match** for the token, factory and both original showcase vaults. [Inspect the four verified contracts](docs/network.md#verified-contracts-on-bscscan).

**Wallet testing.** [MetaMask round 2](evidence/metamask-round-2.md) passed on a locally served production build connected to BSC Testnet. MetaMask flagged the Vercel origin as unsafe. TierPact pauses wallet access there while the warning remains unresolved. The [read-only report](https://tierpact-protocol.vercel.app/testing.html) and its [GitHub Pages copy](https://atharvdhiman.github.io/tierpact-protocol/testing.html) link all 11 transactions.

The two tiers are public. The order sizes below are disclosed synthetic inputs. Only the authorized accounts checked their private results. The recording separates public BSC stills from the local Hardhat receipt walkthrough.

## Why one unit matters

At 99 requested credits, only 75 are willing to pay 10. Buyer C will pay at most 8. One more credit from C makes 100 eligible at 8. The decision has to include C when checking that price, even though C was excluded at 10.

| Synthetic receipt | Order | Deposit | Filled | Charge | Refund |
| --- | --- | ---: | ---: | ---: | ---: |
| 99 · Buyer C | 24 at 8 | 192 | 0 | 0 | 192 |
| 100 · Buyer A | 40 at 10 | 400 | 40 | 320 | 80 |

The seller delivers 25 extra credits for 50 extra tpUSD. At a delivery cost of 2 per credit the extra revenue just covers that cost. Use the seller calculator in the walkthrough to change the assumption. The [proposed pilot](docs/pilot.md) tests willingness to share orders and the seller's break-even point. The [production plan](docs/production.md) covers release criteria and what to do if settlement stalls. No customer study has been run.

![TierPact landing page with 99- and 100-credit examples](submission/screenshots/landing.png)

[Mobile home](submission/screenshots/mobile-landing.png) · [100-credit example](submission/screenshots/100.png)

## Try the 99 → 100 demo

Use Node 22.19.0 with npm. From the checkout root on Windows or Linux run these commands.

```sh
npm ci
npm run dev
```

Open the loopback URL printed by Vite. Choose **Try the demo** to see the 99-credit example, then **Try 99 → 100**. Both examples work without a wallet. You can also open either example directly from its card on the home page.

Tap a buyer coin to open the corresponding receipt. Choose **View split** and select Buyer A to follow the 400 tpUSD deposit through escrow. The seller gets 320 and A gets 80 back. **All buyers** restores the group totals.

Select a price stack to inspect eligibility. Drag sideways to rotate the group. Open **3D view** to tilt a single stack, separate its layers and compare eligible volume against each threshold. The arrow keys rotate the focused model and Home centers it. The planet, crystal and cube each respond to a tap. Open the vault under **View split** to see the deposit equation. The 3D controls only change the view.

For a no-sale example, reset to 99 and set every ceiling to 8. The lab uses synthetic orders, works offline after setup and never sends transactions.

Move the pointer to rotate the device on the home page. Choose **Pause page motion** on desktop or use the pause button beside the buyer coins to stop the animations. The app respects reduced motion and remembers the light or dark theme for the lab and account screens.

For the interactive contract walkthrough run `npm run rehearsal` and open [the separate local app](http://127.0.0.1:4188/rounds). Choose **Launch a round** as Seller. Use the account selector to submit as A, B and C. A visitor can advance after the local deadline. Try withdrawals, a one-credit redemption and the merchant check-in. See [step-by-step testing](docs/testing.md). The rehearsal uses disposable accounts and synthetic plaintext data.

## Check the numbers

| Round | Orders A / B / C | Eligible at 8 / 10 / 12 | Deposit | Price | Credits | Charges | Refunds | Seller |
| --- | --- | --- | ---: | ---: | --- | --- | --- | ---: |
| 99 | 40@10 / 35@10 / 24@8 | 99 / 75 / 0 | 942 | 10 | 40 / 35 / 0 | 400 / 350 / 0 | 0 / 0 / 192 | 750 |
| 100 | 40@10 / 35@10 / 25@8 | 100 / 75 / 0 | 950 | 8 | 40 / 35 / 25 | 320 / 280 / 200 | 80 / 70 / 0 | 800 |

These are independent rounds. Actual orders are immutable. A and B pay 150 less together. C pays 200 and joins. The seller receives 50 more. Against an illustrative list price of 12, the 100 credits cost 800 instead of 1,200, a difference of 400 or 33.33%. The 150 returned from escrow is a different comparison. These numbers are in test units.

[View the 99-credit case](submission/screenshots/99.png) · [Explore separated layers](submission/screenshots/3d-view.png) · [Trace the deposit split](submission/screenshots/deposit-flow.png) · [Open the synthetic buyer receipt](submission/screenshots/buyer-receipt.png) · [Mobile order capture](submission/screenshots/mobile-order.png) · [Mobile lab](submission/screenshots/mobile-explore.png) · [Light mode](submission/screenshots/light.png) · [Testnet proof view](submission/screenshots/public-dark.png)

## Independent verification

```sh
npx playwright install chromium
npm run check
```

The integrated command checks the environment, compiles with locked solc-js, generates ABIs, lints, typechecks, runs pricing and network tests, deploys the local protocol in memory, builds the SPA and tests it in Chromium. **69 local tests passed** on Windows, including 2,500 seeded pricing comparisons and two browser-to-contract paths. See [the full commands](docs/testing.md), [results](evidence/local.json) and [computation measurements](evidence/contracts.json).

| Component | Responsibility |
| --- | --- |
| [Reference](packages/core/index.ts) | Bigint calculator for disclosed scenarios and controlled assertions |
| [Vault](contracts/RoundVault.sol) | Independent encrypted demand for each tier, one frozen price, cursor-based allocation, pull payments, recovery, spend and public proof |
| [Factory](contracts/RoundFactory.sol) and [asset](contracts/TierPactUSD.sol) | Isolated vaults and one vetted, capped six-decimal ERC-7984 test asset |
| [SDK](packages/sdk/index.ts) | Verified reads, browser wallet checks, encrypted order preparation, permitted reads, payments and public receipt replay |
| [Application](apps/web/src) | Explore, Rounds, My orders and Verify with a separate local rehearsal build |

A public order book exposes demand and bidding limits to rivals. TierPact counts only valid orders backed by the full actual deposit. The price is the cheapest independently feasible tier. No eligible tier means full recovery of actual deposits. Only the final price has a public decryption path. Timing, membership, gas and attempts remain visible. Small groups and a seller who knows the proceeds can infer demand.

## Separate testnet path

Run `npm run verify:bsc` to replay both scripted rounds and the independent [MetaMask round](https://atharvdhiman.github.io/tierpact-protocol/#/verify/2) against the [public manifest](deployments/97.json). Run `npm run report:bsc` to check transaction fees, contract creation inputs and access permissions. Public verification requires no faucet funds. The app refuses testnet writes without a valid deployment, verified code and chain 97. Use [the Windows and Linux runbook](docs/network.md) for dedicated test identities, operator permissions, gas caps, dry runs, explicit writes and independent replay. The [hosting guide](docs/hosting.md) covers the static site. Never use a real wallet, real funds or sensitive order data.

## Before a real pilot

This project is unaudited. A deterministic in-browser computation illustrates voucher use. Paid compute, guaranteed merchant fulfillment, disputes and commercial validation are out of scope. The development host cannot establish public-network confidentiality. Review [privacy and trust](docs/privacy.md), [protocol and recovery](docs/protocol.md), [versions and override](docs/compatibility.md), [pilot and prior work](docs/differentiation.md) and [event rules](docs/requirements.md). No affiliation with a compute provider or organizer is implied.

Original code uses the [MIT license](LICENSE). See [third-party notices](THIRD_PARTY.md).
