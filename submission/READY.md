# Publication and submission record

The live website now includes a [wallet-free walkthrough](https://atharvdhiman.github.io/tierpact-protocol/#/verify/guide) with the two price proofs, sample role views, a no-sale example and seller costs. The [desktop](screenshots/guide.png) and [mobile](screenshots/mobile-guide.png) screenshots and the [pilot plan](../docs/pilot.md) supplement the original submission. The gallery and demo below record the files actually uploaded.

HackQuest confirmed [TierPact](https://www.hackquest.io/projects/TierPact) as a solo submission to the [BNB Privacy Hackathon](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon) on 18 December 2026 at 21:21 IST. [Public evidence](../evidence/README.md) covers two scripted BSC Testnet rounds and a separate [MetaMask test](../evidence/metamask-round-2.md). The [link file](links.json) lists the URLs used by the submission check.

| Deliverable | Public link or status | Review |
| --- | --- | --- |
| Code | [GitHub](https://github.com/AtharvDhiman/tierpact-protocol) | [Source and instructions](../README.md) |
| Live app | [TierPact on Vercel](https://tierpact-protocol.vercel.app/) | [GitHub Pages mirror](https://atharvdhiman.github.io/tierpact-protocol/) · [99-credit proof](https://tierpact-protocol.vercel.app/verify/0) · [100-credit proof](https://tierpact-protocol.vercel.app/verify/1) |
| X thread | [First post](https://x.com/zordan_gam28004/status/2133920708283785502) | [All six posts](THREAD.md) |
| Three-minute video | [Watch online](https://atharvdhiman.github.io/tierpact-protocol/watch/) | Silent, captioned, 1080p · [Script](NARRATION.md) |

## Solo entry

**Atharv Dhiman** submitted TierPact under **Zama — Confidential Onchain Finance** with **Zama** selected as the custom track. HackQuest displayed “Project Submitted” and “Successfully Submit Project”. The signed-in [My Hackathon dashboard](https://www.hackquest.io/my-hackathon) then listed TierPact under the BNB Privacy Hackathon with the selected prize track. On 19 December the signed-in dashboard still listed the submission. A signed-out browser loaded the 165-second public demo. Judging results are separate.

The [project page](https://www.hackquest.io/projects/TierPact) was updated before submission. The four URLs above match the final form. The [logo](gallery/logo.png) and four 1280 × 720 gallery images are archived here in upload order.

On 19 December 2026 the saved project page showed **100 Info Complete** and **Submitted to BNB Privacy Hackathon**. HackQuest confirmed the progress and deployment updates synced to the active hackathon. The percentage measures form completion. The organizers decide prizes separately.

## Updated HackQuest demo

On 18 December 2026 the HackQuest project editor confirmed that the revised **Demo Video** synced to the active hackathon. The public [TierPact project](https://www.hackquest.io/projects/TierPact) now serves the [1080p video with English female narration and captions](https://assets.hackquest.io/hackathons/projects/demoVideo/DjVsP1Q0dgFa5WfxgbTE8.mp4). It runs 2 minutes 45 seconds and uses a synthetic voice. The earlier three-minute GitHub Pages walkthrough remains available at the separate submission link above.

The hosted MP4 was read back from the public project page and matched the approved sharing copy byte for byte (46,433,964 bytes, SHA-256 `458ebc22f13ca2143c32aee729c818eee940d607d3fa417f30bf1ec6e7c91287`).

| [Home](gallery/01-home.png) | [100 credits](gallery/02-100.png) |
| --- | --- |
| ![Home with the interactive hand](gallery/01-home.png) | ![100 credits at 8 tpUSD](gallery/02-100.png) |
| [3D view](gallery/03-3d.png) | [Testnet verification](gallery/04-testnet.png) |
| ![Interactive 3D price tiers](gallery/03-3d.png) | ![Verified BSC Testnet round](gallery/04-testnet.png) |

The [entry notes](HACKQUEST.md) and [pitch](PITCH.md) explain the demo. Run `npm run check:submission` to check anonymous access to the four links and replay the chain 97 proofs. This command only reads public data and updates the local evidence file.

## Review without a wallet

MetaMask flagged the Vercel origin. Wallet access there is paused. The [static test report](https://atharvdhiman.github.io/tierpact-protocol/testing.html) lists all 11 transactions. [Verify round 2](https://atharvdhiman.github.io/tierpact-protocol/#/verify/2) checks the factory and vault receipts against BSC Testnet. The [Zama deadline](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon) is 15 January 2027 at 23:59 UTC, which is 16 January at 05:29 IST.

## What can be shared for review

The source archive includes the repository files, screenshots, silent MP4, evidence and submission record. The evidence identifies **public** disposable test addresses. No signing materials are included. The Pages zip is for static hosting only. The separate Solidity standard JSON zip supports independent compilation. Give reviewers the checksums. Never share .local, private keys, passwords, session signatures, raw browser profiles, personal documents or unpublished identity data. All known examples in this package are synthetic.
