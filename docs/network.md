# Chain 97 runbook

**Deployed on BSC Testnet.** The [tpUSD token](https://testnet.bscscan.com/address/0x81F5c8Eb4A2cdE26047d54A465bf86fAD5eB32a7) and [factory](https://testnet.bscscan.com/address/0xB8Afee8fc4155401B77f543c8a5FC04A5B389cC2) are recorded in the [chain 97 manifest](../deployments/97.json). For read-only checks, install dependencies and run `npm run verify:bsc` once both showcase rounds are complete. To inspect fees, constructor arguments and output permissions, run `npm run report:bsc`. These commands require internet access and no test funds or private keys. You can also open **Verify** in the web app.

## Verified contracts on BscScan

BscScan accepted the bytecode and ABI for all four deployments. We opened each **Code** tab and confirmed the contract name, **Exact Match** status and compiler `v0.8.30+commit.73712a01`.

| Contract | Testnet source and ABI | BscScan result |
| --- | --- | --- |
| TierPactUSD | [0x81F5c8Eb4A2cdE26047d54A465bf86fAD5eB32a7](https://testnet.bscscan.com/address/0x81F5c8Eb4A2cdE26047d54A465bf86fAD5eB32a7#code) | Exact Match |
| RoundFactory | [0xB8Afee8fc4155401B77f543c8a5FC04A5B389cC2](https://testnet.bscscan.com/address/0xB8Afee8fc4155401B77f543c8a5FC04A5B389cC2#code) | Exact Match |
| RoundVault · 99 credits | [0x957C11638b8e642169Eabc163Cc923D6663bA949](https://testnet.bscscan.com/address/0x957C11638b8e642169Eabc163Cc923D6663bA949#code) | Exact Match |
| RoundVault · 100 credits | [0x78bf60d0aC337d691c543e9CAf4b7e23296F139E](https://testnet.bscscan.com/address/0x78bf60d0aC337d691c543e9CAf4b7e23296F139E#code) | Exact Match |

The submissions used Solidity Standard JSON input with Cancun, `viaIR` and 200 optimizer runs. Compare the [recorded input and runtime hashes](../evidence/bsc-source.json) with the [compiler metadata](../evidence/compiler.json) and [deployment manifest](../deployments/97.json). The command `npm run verify:bsc` checks chain data independently of this manual explorer review.

## What has been checked

On 17 December 2026 the [Season 6 announcement](https://www.zama.org/post/zama-developer-program-mainnet-season-6-build-confidential-finance-on-bnb-chain) linked the [registry](https://testnet.bscscan.com/address/0x84c5B9669b1BA109D31096c64AFEF1473Ac4Db43), [confidential wrapper](https://testnet.bscscan.com/address/0xbD875FBC6048461f703691793049Da082CeF9e78) and [USDCMock](https://testnet.bscscan.com/address/0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc). RPC reads confirmed the registry pair, underlying, six decimals on both assets, 1:1 rate, ERC-7984 support and confidential protocol ID 10001. A simulated mint call did not revert. It could not establish actual faucet availability, limits or receipt of tokens. Explorer source was unavailable to automated reads and the underlying source was missing from Sourcify. The [wrapper implementation](https://sourcify.dev/server/v2/contract/97/0xc2200ccdb8900a7678f0223528536332c2496795?fields=abi) has administrative observer and upgrade functions. No observers were registered at the check.

The deployment therefore uses the capped [TierPact Test USD](../contracts/TierPactUSD.sol) fallback. There is no wrapping transaction. A 1,000 tpUSD grant per test wallet is publicly predictable, independent of order size, and limited to 10,000 wallets. Six decimals give one million base units per test dollar. Nothing is exchangeable for money or commercial compute.

The [SDK chain preset](https://docs.zama.org/protocol/sdk/guides/configuration) uses the shared, keyless relayer. Preflight requests a genuine two-input encryption proof for public synthetic values bound to the published wrapper address solely as a test domain. It discards the handles and proof. This checks the input path without invoking a contract. Actual orders use their own factory vault and signer. The [preflight](../evidence/bsc-preflight.json) was taken after the seller received 0.1 tBNB and sent 0.005 to each buyer. The actual deployment uses those same four dedicated accounts. The evidence file contains the precise block, response time and measured gas estimate. Estimates are snapshots and exclude future transactions.

For a separate online browser check, run `npm run compile`, `npx playwright install chromium` and `node scripts/browser-proof.mjs`. It builds an isolated page under the same Vite configuration and security headers, starts a temporary loopback server on port 4579 and requires Zama's encryption worker. The probe uses public test contracts as input domains with a signer that cannot sign. It cannot submit an order. [Chromium evidence](../evidence/browser-proof.json) records two encrypted handles and a 262-byte proof. The application pins the worker and performs a digest and MIME check on the local TFHE binary. The SDK worker uses its bundled WASM and fetches Zama's public key and common reference string from the permitted testnet key host.

## Running a different deployment

The included manifest identifies the original deployment and must remain paired with its public evidence. Run a new deployment only in a separate, fresh checkout. Move the copies of `deployments/97.json`, `evidence/bsc-verified.json` and `evidence/bsc-receipts.json` outside that checkout before starting. Initialize new test wallets there, then obtain free test gas for that new seller. The demo checks the original seller on resumption. Never reuse another checkout's journal, or replace the manifest of a run in progress.

## Windows PowerShell

**One request option.** Follow the [free gas guide](gas.md) to fund just the dedicated seller. Run `./scripts/testnet.ps1 gas` to inspect the planned split. The alternative is to fund each dedicated test wallet independently. Do not repeat faucet requests to bypass a limit.

Once the seller has enough free test gas and you have checked all four public addresses, `./scripts/resume.ps1 -Write` distributes gas to the dedicated buyers, runs the preflight, deploys, executes both timed showcases, verifies the public evidence and rebuilds the two static targets. It stops on any failed phase. No online publishing is included. Without `-Write` the runner only previews gas and runs preflight, so preflight will still report zero buyer balances before the split.

Use this workspace and its existing Windows profile. The local keystores are encrypted. A test-only passphrase protected by Windows DPAPI stays under the ignored `.local/bsc97` directory. An archive or a new checkout does not include it. For a fresh Windows checkout only, run `./scripts/testnet.ps1 init` after dependency installation. This creates the four test identities and prints their public addresses. Reinvocation retains them.

```powershell
npm ci
npm run check
./scripts/testnet.ps1 preflight
./scripts/testnet.ps1 deploy
./scripts/testnet.ps1 demo
```

Use free test gas only. The [official BSC faucet guide](https://docs.bnbchain.org/bnb-smart-chain/developers/faucet/) covers developer community options. If the web faucet requires mainnet ownership, use a free official developer channel manually. Follow its rules per person and address. Never buy BNB, send real funds, bridge or expose a private key. A blocked preflight exits nonzero. The default deploy and demo invocations are read-only dry runs.

After funding, verify the network and approve only this test deployment. Each write command requires the explicit flag.

```powershell
./scripts/testnet.ps1 preflight
./scripts/testnet.ps1 deploy -Write
./scripts/testnet.ps1 demo -Write
./scripts/testnet.ps1 verify
npm run build
```

## Linux or a separate fresh checkout

Use Node 22.13+ with npm. Keep the local folder on an encrypted private volume and set a unique test-only passphrase in a private terminal or a local secret manager. Do not place keys in frontend environment variables. The optional server-side settings are listed in [the example](../.env.example). A password is only needed for generating identities and writing. Keep it available locally for any interrupted run.

```bash
npm ci
npm run check
umask 077
read -rs -p "New local test passphrase (16+ characters) " TP_KEYSTORE_PASSWORD
export TP_KEYSTORE_PASSWORD
npm run deploy:bsc -- --init-test-wallets
npm run preflight:bsc
npm run deploy:bsc
npm run demo:bsc
# Fund the test accounts from a free source before the next commands.
npm run preflight:bsc
npm run deploy:bsc -- --write
npm run demo:bsc -- --write
unset TP_KEYSTORE_PASSWORD
npm run verify:bsc
npm run build
```

A hosted static build cannot sign deployments. After a confirmed deployment, an injected testnet wallet can manually launch an independent round in the app and approve or decline each action. Each buyer uses a separate dedicated account. The operator approval authorizes the specific vault to move confidential funds for at most ten minutes or until its deadline, whichever comes first. The one-order contract enforces sender, destination and maximum. Revoke early if needed. A successfully recorded order can have zero funded demand. Unlock the receipt before treating escrow as complete. Private views request a signed authorization for one contract, using a one-day SDK permit held in memory only for that operation. A transaction confirmation alone proves no amount.

## Limits and resumption

- The CLI allows only three public [BSC testnet endpoints](https://docs.bnbchain.org/bnb-smart-chain/developers/json_rpc/json-rpc-endpoint/). If needed set `TP_RPC` to `https://bsc-testnet.bnbchain.org` or `https://bsc-prebsc-dataseed.bnbchain.org`. The default is `https://bsc-testnet-dataseed.bnbchain.org`. It batches calls with throttling and rejects stale, future and non-97 responses. The transaction checks require fresh RPC, signer and wallet chain confirmation. Estimates include 20% gas headroom, zero native transfer value and a default 0.02 tBNB maximum per transaction. The optional `TP_MAX_TX_TBNB` ceiling cannot exceed 0.05. A wallet may suggest a different fee. Decline any non-testnet request or excessive fee.
- The scripted demo creates two independent, permissionless 20-minute rounds in sequence. Leave at least 40 minutes plus network time. It uses the same three buyers, checks their private receipts and balances against the bigint oracle, triggers refunds and seller withdrawals, redeems one credit per round, checks both authorized redemption views, checks in once, then publishes each tier. No time manipulation is used on chain 97. Unexpected third-party participation halts fixture assertions.
- Restart the same command after interruptions. Do not run two write processes at once. A public-hash journal in `.local/bsc97/progress.json` records each step before broadcast. The script will stop on a pending, missing or reverted receipt. Check that hash and sender nonce on testnet BscScan. Wait for pending transactions. If a transaction is conclusively absent or reverted, back up the journal locally and remove only its failed entry before retrying. Never retry an uncertain or already-confirmed order. A grant that expires before submission may be refreshed.
- To advance a single round without replaying the demo, run `npm run demo:bsc -- --advance=0 --write` with the test passphrase available, replacing 0 with its public ID. On Windows an alternative is the app's Advance control. The cursor advances once per confirmed transaction. At or after deadline plus 24 hours an incomplete campaign enters recovery. Buyers withdraw their remaining actual deposits independently. Public proof delays cannot block payouts. If a stranger advanced a showcase, confirm its genuine external transaction hashes and add those to the matching manifest's `txs` before rerunning verification.

## Independent evidence and SDK example

`npm run verify:bsc` is read-only. It requires [manifest format version 1](../deployments/97.example.json), compares normalized runtime bytecode against the local compiler output, checks the full runtime hashes and immutable settings, replays canonical receipts at the correct addresses, and checks the published tier against the independently declared synthetic scenario. It verifies payout and redemption attempts, never private values or delivery. The proof is accepted by the vault's KMS signature check. Code and state history explain how the encrypted handle was derived. The independent report checks the creation input for the two direct deployments and the original factory calls for both vaults. The [constructor values](../evidence/bsc-receipts.json) are ABI encoded with a `0x` prefix.

```ts
import { browserClient, estimateMaximum } from '../packages/sdk'

const reader = await browserClient()
const [id] = await reader.discover()
const publicRound = await reader.verify(id)

// Only after explicit test-wallet connection, a reviewed grant and local preview.
const buyer = await browserClient({ wallet: window.ethereum })
const maximum = estimateMaximum(quantity, ceiling, publicRound.decimals)
const sealed = await buyer.prepareOrder(id, quantity, ceiling)
const confirmation = await buyer.submit(id, sealed)
const privateReceipt = await buyer.receipt(id)
```

Read-only verification replays the two scripted showcases and the independent [MetaMask run](../evidence/metamask-round-2.md). The manifest keeps the latter in `receiptArchives` so that it stays separate from the scripted fee ledger. The SDK checks the registered vault, runtime code, factory event, public seller, deadline and canonical receipts. In round 2 the factory call and eight vault calls produced 11 public events. The claim and operator grant are token calls and appear separately in the 11-transaction report. Rounds outside the manifest use a bounded recent window of 991 blocks and 50 transaction hashes. Use BscScan for older activity and the immutable vault getters for the current state. API integrations should discard pending private results and client references on account, chain, timeout or lock changes. Do not log the example's private variables.

If the primary RPC rejects a new round's event query with `-32005`, the SDK retries that query once at `https://bsc-prebsc-dataseed.bnbchain.org`. It checks the chain and recent block time before using that endpoint. The original RPC still verifies each transaction receipt, block hash, block range and vault event. The retry does not send transactions or open a wallet.
