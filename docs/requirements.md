# Event and source log

On 19 December 2026 the public HackQuest registration page and Zama track instructions still listed the same deliverables and deadline. The [HackQuest track](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon) and [BNB Chain schedule](https://www.bnbchain.org/en/blog/introducing-the-bnb-chain-privacy-hackathon-with-65-000-in-base-prizes) put the cutoff at **15 January 2027, 23:59 UTC** or **16 January 2027, 05:29 IST**. No extension was indicated. The signed-in dashboard listed TierPact under Zama — Confidential Onchain Finance. See the [submission record](../submission/READY.md).

[Zama season 6](https://www.zama.org/post/zama-developer-program-mainnet-season-6-build-confidential-finance-on-bnb-chain) calls for an application on BNB Smart Chain testnet using Zama, accessible contract and UI code with documentation, a live website, a three-minute demo pitch and a published X thread or article. The general event mentions an X post. The more specific track deliverable is used here. See the [four-link checklist](../submission/READY.md).

| Review question | Where to look | Unresolved evidence |
| --- | --- | --- |
| Why confidentiality matters | [Order comparison](differentiation.md), [proposed pilot and seller economics](pilot.md) | Customer research |
| Who can read which result | [Interactive roles](https://atharvdhiman.github.io/tierpact-protocol/#/verify/guide), [boundaries](privacy.md), ACL and proof tests, [MetaMask round 2](../evidence/metamask-round-2.md) | Independent review |
| Can the entire payment clear | [Local measurements](../evidence/contracts.json), [chain 97 replay](../evidence/bsc-verified.json) | Independent pilot |
| Can a buyer understand the trade | [Live app](https://atharvdhiman.github.io/tierpact-protocol/), [screenshots](../submission/screenshots/), keyboard and narrow layouts | User research |
| What would production take | [Readiness and recovery plan](production.md), [protocol](protocol.md), [privacy limits](privacy.md) | Audit, service and operational validation |

## Integrated sources

Rechecked the same sources before packaging on 17 December 2026. The deadline and Zama deliverables matched the initial reading. No change affecting the implementation was identified.

- The [SDK](https://docs.zama.org/protocol/sdk) and [configuration](https://docs.zama.org/protocol/sdk/guides/configuration) describe the chain 97 preset, keyless test relayer and worker. See [compatibility](compatibility.md) for the actual locked combination.
- Checked [Solidity configuration](https://docs.zama.org/protocol/solidity-guides/confidential-smart-contracts/configure.md), [encrypted operations](https://docs.zama.org/protocol/solidity-guides/confidential-smart-contracts/operations.md), [ACLs](https://docs.zama.org/protocol/solidity-guides/confidential-smart-contracts/acl.md) and [public decryption](https://docs.zama.org/protocol/solidity-guides/confidential-smart-contracts/public-decryption.md). Use the BSC config, persist newly produced handles and publish only a dedicated output.
- Reviewed the official [Hardhat](https://github.com/zama-ai/fhevm-hardhat-template) and [Foundry](https://github.com/zama-ai/fhevm-foundry-template) templates and [chain reference](https://docs.zama.org/protocol/solidity-guides/foundry/reference/chains-and-rpc). The integration uses one Hardhat stack and the official cleartext development host. This is original code.
- Checked the [OpenZeppelin confidential API](https://docs.openzeppelin.com/confidential-contracts/api/token) and [token guide](https://docs.openzeppelin.com/confidential-contracts/token). ERC-7984 transfers return the actual encrypted amount. The SDK preset and the addresses linked by Zama were checked against chain 97. The [read-only result](../evidence/bsc-preflight.json) records registry association, rate, metadata and the remaining mint uncertainty. tpUSD replaces this external faucet.
- [BNB faucet instructions](https://docs.bnbchain.org/bnb-smart-chain/developers/faucet/) include manual Discord or Telegram access and a daily user cap of 0.3 tBNB. Use only a zero-cost route. The [public RPC guide](https://docs.bnbchain.org/bnb-smart-chain/developers/json_rpc/json-rpc-endpoint/) specifies 10,000 requests per five minutes. Keep reads bounded.
- [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/) limits individual static assets to 25 MiB. The local build checks each asset. Vercel serves the primary app with wallet access paused. GitHub Pages hosts the mirror and captioned walkthrough.
- [Quorum402](https://ethglobal.com/showcase/quorum402-8tf0t) and [GroupDeal](https://github.com/tanka420/group-deal) were checked as product references. See [differentiation](differentiation.md).
