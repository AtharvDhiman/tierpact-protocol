# Fund the test demo with one faucet request

Use only valueless **tBNB on BNB Smart Chain testnet, chain ID 97**. No purchase, bridge, mainnet transfer, real wallet or paid API is needed. The project uses four dedicated local accounts. You can request free test gas once for the seller, then use the local command to fund the three buyers.

The original showcase has already been funded. **Do not send additional funds.** Reading the public deployment through Verify requires no wallet or gas. The instructions below apply to a fresh, independent deployment.

## Get the public recipient

1. In the original workspace run `npm run gas:bsc`. This is a read-only preview. It prints the dedicated seller address, buyer balances and the estimated shortfall. The [last public preflight](../evidence/bsc-preflight.json) is a snapshot. A fresh installation has different keys and **must use its own preview address**. For a fresh project, follow [the keystore instructions](network.md) first.
2. Copy the entire **Seller** address shown by your own preview. Use the [official BNB Chain faucet instructions](https://docs.bnbchain.org/bnb-smart-chain/developers/faucet/). Choose the official Telegram support bot or the official Discord support ticket if the web faucet asks for a mainnet balance. Open the channel through the documentation and complete the steps yourself.
3. Ask for **0.05 tBNB** for development on BSC testnet, if the channel permits that amount. A sample message is “I am developing TierPact for the BNB Chain Privacy Hackathon. Could I receive 0.05 tBNB on BSC testnet, chain 97, for my project test address [seller address]?” Replace the bracketed text with your public address. Respect provider limits. Never disclose passwords, recovery phrases, private keys or keystore files. Decline any request for money or mainnet access.
4. Check your seller address on [testnet BscScan](https://testnet.bscscan.com/) and repeat the dry run. Wait until **shortfall** reads zero. The buyer balances can still be empty at this point.

## Authorize the distribution

After reviewing all three recipients, run only the commands appropriate to your environment. The first command in each pair makes public **testnet** transfers. The second checks readiness. Keep the same accounts throughout the deployment.

On Windows with the original DPAPI-protected test identities use these commands.

```powershell
./scripts/testnet.ps1 gas -Write
./scripts/testnet.ps1 preflight
```

On Linux with the matching test keystores unlocked as described in the [network guide](network.md) use these commands.

```sh
npm run gas:bsc -- --write
npm run preflight:bsc
```

Resume the [deployment runbook](network.md) when the checks pass. A common source of test gas publicly links these four synthetic accounts. This is suitable for the disclosed demo only. It does not make participants anonymous.

## Amounts and safeguards

- The script fills each dedicated buyer's balance up to **0.005 tBNB** once and keeps **0.01 tBNB** in the seller before distribution. Buyers already at or above the target are skipped. The three transfers cannot move more than 0.015 tBNB in total, plus up to 0.0001 tBNB in gas per transfer. A lower configured fee cap takes precedence. The total including fees and reserve cannot exceed 0.0253 tBNB for a fresh group. The suggested 0.05 gives the seller additional deployment headroom.
- On 17 December 2026 a read-only check at [BSC testnet block 148944667](https://testnet.bscscan.com/block/148944667) returned 100,000,000 wei per gas. With an empty seller, a plain zero-value test estimate returned 21,000 gas. At that price, one transfer costs 0.0000021 tBNB. Three empty buyers require 0.015 tBNB plus 0.0000063 in fees plus the 0.01 reserve, or **0.0250063 tBNB** at the seller. The script requests a fresh estimate for the actual value before sending. Prices may change.
- At that same gas price, 0.005 tBNB corresponds to 50 million gas units. The peak [local submitOrder measurement](../evidence/contracts.json) was about 3.26 million gas. The [public token deployment estimate](../evidence/bsc-preflight.json) is a separate snapshot. The chosen balances are planning allowances. Full testnet settlement still depends on actual gas and relayer conditions.
- This command accepts no custom address or amount. It checks the account set against the local keystores and journal, checks contract code is absent at each recipient, validates chain ID and signer before a transfer, and requires the quoted balance plus reserve. Only plain transfers on chain 97 can proceed. Every checkpoint records a public hash before broadcast and is checked against the original sender, recipient and transaction. Pending or uncertain records stop the command. Resolve them using the [recovery instructions](network.md). Never run multiple distribution or deployment processes simultaneously.
- Repeating the command after a confirmed distribution will **not** replenish buyers who later spend gas. A later shortage requires another approved free funding source. No funds are swept back automatically.
