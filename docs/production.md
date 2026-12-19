# From testnet settlement to a paid compute service

**Current decision — testnet only.** The [two scripted rounds](../evidence/README.md) reached prices of 10 and 8 on BNB Smart Chain Testnet. A [separate MetaMask run](../evidence/metamask-round-2.md) completed 11 transactions from a local build with one buyer. The [vault](../contracts/RoundVault.sol) and [test asset](../contracts/TierPactUSD.sol) restrict deployments to chains 97 and 31337. No independent audit, paid compute delivery or customer validation has taken place.

## Proposed release gates

Each stage needs a named owner and evidence before proceeding.

| Stage and owner | Required evidence |
| --- | --- |
| 1. Wallet access · Release owner | Keep Vercel read-only pending confirmed clearance of the [MetaMask warning](hosting.md). Review the provider guard, notices and tests. Verify the hostname, chain and deployed code. Test warning-free connection, rejection, account changes, receipt locking and a full synthetic round. Restore read-only mode on regression. |
| 2. Demand · Product lead and reseller | Run the [three-buyer comparison](pilot.md). Document refusals, comprehension, refund completion and seller economics under both order mixes. Repeat with an independent group before funding a delivery integration. |
| 3. Reliability · Protocol and operations leads | Require ten of ten eight-slot testnet rounds to reach Ready within 30 minutes of closing, with zero unexplained balances. Track gas per role, proof delays, private read failures and time to Ready separately. On the [local test host](testing.md), reproduce recovery after stalled allocation and retry after a partial transfer. |
| 4. Delivery · Merchant engineer | Authenticate each job. Persist one record per chain, vault, buyer and attempt. Privately verify the debit. Demonstrate one delivered job despite duplicate requests and restarts, zero for failed debits and a remedy for paid but undelivered jobs. Check in both outcomes consistently. |
| 5. Real value · Independent reviewers and service owner | Audit contracts, client and operations. Resolve and retest all critical and high findings. Assess asset governance, transfer behavior, disclosure rules, licenses, recourse and exposure limits. Require a separate reviewed deployment and explicit launch decision. Leave the test deployment unchanged. |

## How to run or stop a round

**Before opening.** Assign an operator and backup with test gas. Confirm the [deployment](../deployments/97.json), expected participants and chain deadline. A short payment consumes one of eight slots and a person can use multiple addresses. Commercial rounds need enforced admission and capacity for every possible fill, up to 800 credits under today's limits. Explain [inference risks](privacy.md) before enrollment.

**At the deadline.** Call `advance()` once to freeze the price, then once per slot. A full round needs nine successful calls. Check the stage and cursor after each confirmation because anyone can advance. Hand off after 15 minutes without progress. A delayed public tier proof does not block payments.

**If something fails.** Stop new invitations and orders through the app on a wallet warning, code mismatch, unexpected participant, disclosure or accounting discrepancy. The deployed contracts have no pause or cancellation function. Preserve public transaction references, keep claim guidance available and investigate before resuming. Never request private receipts or signing material.

**Reconcile.** If unfinished at or after the deadline plus 24 hours, the next advance enters irreversible Recovery. Buyers can withdraw their actual deposits. There are no seller proceeds or credits. In Ready, buyers and the seller check their own payments and remaining claims. A withdrawal event can represent zero paid. Retry outstanding claims through the [settlement procedure](protocol.md) once the chain and token are available. A check-in alone cannot establish delivery.
