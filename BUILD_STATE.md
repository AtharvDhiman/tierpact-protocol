# TierPact build state

18 December 2026 · TierPact · ₹0 additional spend

- The [landing page](submission/screenshots/landing.png) opens the 99- and 100-credit examples. The lab shows the 3D price tiers, buyer receipts and the deposit split. Rounds, My orders and Verify share the same design.
- `npm run check` passed all 60 tests on Windows (20 Node, 21 Hardhat and 19 browser), with zero failures or skips. The browser tests include the landing menu, hand rotation, reduced motion and mobile navigation. See the [evidence](evidence/README.md).
- BSC 97 — received 0.1 tBNB on the dedicated seller. Distributed 0.005 each to A, B and C. Preflight passed. Deployed tpUSD and the factory at blocks 148954017 and 148954031, respectively. Check deployments/97.json for the current confirmed addresses and hashes. No real funds used.
- BSC settlement — ./scripts/resume.ps1 -Write completed. Public tiers 10 and 8. All private SDK assertions passed. npm run report:bsc verified 44 transactions, 0.0030827264 tBNB gas fees and 434 final permission flags. Independent reproduction from public hashes passed. BscScan source publication was not attempted. No injected wallet used for live signing.
- [Source](https://github.com/AtharvDhiman/tierpact-protocol) · [Vercel app](https://tierpact-protocol.vercel.app/) · [GitHub Pages mirror](https://atharvdhiman.github.io/tierpact-protocol/) · [Three-minute captioned video](https://atharvdhiman.github.io/tierpact-protocol/watch/). The Pages build passed the local browser test. The recording separates public testnet evidence from the cleartext Hardhat walkthrough.
- HackQuest confirmed solo registration. Final project submission is pending. The [six-post X thread](https://x.com/zordan_gam28004/status/2133920708283785502) was visible without signing in. The [checklist](submission/READY.md) covers the four links and chain 97 replay.
