# Publication checklist

Three of the four links are live. The X thread and final HackQuest entry are pending. [Public evidence](../evidence/README.md) covers the two settled BSC Testnet rounds. The [link file](links.json) lists the URLs used by the submission check.

| Deliverable | Public link or status | Review |
| --- | --- | --- |
| Code | [GitHub](https://github.com/AtharvDhiman/tierpact-protocol) | [Source and instructions](../README.md) |
| Live app | [TierPact](https://atharvdhiman.github.io/tierpact-protocol/) | [99-credit proof](https://atharvdhiman.github.io/tierpact-protocol/#/verify/0) · [100-credit proof](https://atharvdhiman.github.io/tierpact-protocol/#/verify/1) |
| X thread or article | Unpublished | [Six posts](THREAD.md) |
| Three-minute video | [Watch online](https://atharvdhiman.github.io/tierpact-protocol/watch/) | Silent, captioned, 1080p · [Script](NARRATION.md) |

## Solo entry

1. Open [HackQuest](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon), check the registration status, review eligibility and terms, then register if needed. Choose **Zama — Confidential Onchain Finance**. The deadline is **15 January 2027, 23:59 UTC**.
2. Publish the [six posts](THREAD.md) as one public X thread on the intended account. Copy the link to the first post, check it in a signed-out window and set `x` in [links.json](links.json) to its direct URL.
3. Run `npm run check:submission` to check the public links and replay both proofs. A sign-in wall or blocked request needs manual review. No additional faucet request or wallet transaction is needed.
4. Use the [HackQuest form draft](HACKQUEST.md) and [pitch](PITCH.md). Check the four URLs and any account-specific fields, submit the entry with owner approval and save the confirmation.

## What can be shared for review

The source archive includes the repository files, screenshots, silent MP4, evidence and drafts. The evidence identifies **public** disposable test addresses. No signing materials are included. The Pages zip is for static hosting only. The separate Solidity standard JSON zip supports independent compilation. Give reviewers the checksums. Never share .local, private keys, passwords, session signatures, raw browser profiles, personal documents or unpublished identity data. All known examples in this package are synthetic.
