# Publication checklist

**Both BSC Testnet rounds verified.** The public tier proofs show 10 and 8 tpUSD. See the [evidence summary](../evidence/README.md). Check [links.json](links.json) for verified public links. The HackQuest entry is pending.

| Required public link | Current status | Material available |
| --- | --- | --- |
| Code repository | [GitHub](https://github.com/AtharvDhiman/tierpact-protocol) | [Source and instructions](../README.md) |
| Live website | Pending authorized hosting | [Static upload guide](../docs/hosting.md) |
| X thread or article | Draft only | [Six posts](THREAD.md) |
| Three-minute video | Captioned walkthrough, no upload | [Captioned MP4](TierPact-rehearsal.mp4), [voice script](NARRATION.md), [thumbnail](thumbnail.png) |

## Owner sequence

1. Confirm eligibility, team details and [HackQuest registration](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon). Review terms personally. The advertised cutoff is 15 January 2027, 23:59 UTC.
2. Review the [deployment manifest](../deployments/97.json) and [public receipts](../evidence/bsc-receipts.json). Run `npm run verify:bsc`. No additional faucet request is needed.
3. Review the [source verification instructions](../docs/network.md) and the built SPA with its chain 97 manifest. Publish only with authorization. Review the [website](../docs/hosting.md) and repository in fresh anonymous sessions.
4. Review the [three-minute script](NARRATION.md). The silent cut separates public testnet evidence from local private views. Consider adding human narration and an approved wallet demonstration. Check the final runtime and publish only with approval.
5. Refresh the [pitch](PITCH.md), [form draft](HACKQUEST.md) and [X draft](THREAD.md) to reflect observed results. Publish the thread or article with real links. Put the four final HTTPS URLs in [links.json](links.json).
6. Run `npm run check:submission`. It checks anonymous reachability and reruns the chain verifier. A sign-in wall, rerouted URL or blocked request needs manual review. Verify the content and team details personally before submitting the form.

## What can be shared for review

The source archive includes the repository files, screenshots, silent MP4, evidence and drafts. The evidence identifies **public** disposable test addresses. No signing materials are included. The Pages zip is for static hosting only. The separate Solidity standard JSON zip supports independent compilation. Give reviewers the checksums. Never share .local, private keys, passwords, session signatures, raw browser profiles, personal documents or unpublished identity data. All known examples in this package are synthetic.
