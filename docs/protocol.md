# TierPact settlement

The merchant offers simulated compute vouchers. One unit represents one local demonstration job. A user can launch a round from the registered factory, or join someone else's open round. The protocol has no administrator, upgrade mechanism, fee switch, claim expiry or sweep.

## Contracts and trust

| Contract | Responsibility |
| --- | --- |
| [TierPactUSD](../contracts/TierPactUSD.sol) | OpenZeppelin ERC-7984 payment asset. Each address may claim 1,000 valueless tpUSD once. The global limit is 10,000 claims, or 10 million test units. |
| [RoundFactory](../contracts/RoundFactory.sol) | Stores a vetted payment address and creates isolated vaults with zero-based IDs. A seller cannot substitute a token. |
| [RoundVault](../contracts/RoundVault.sol) | Binds the seller, token, description, closing time, 24-hour grace period, eight slots and price rules. Each vault owns its own payment balance and encrypted receipts. |
| [Test contracts](../contracts/test/) | A storage probe and a partial-transfer fixture. Both require chain 31337. |

Only chains 97 and 31337 are accepted at deployment. The Solidity contracts inherit Zama's [BSC configuration](https://docs.zama.org/protocol/solidity-guides/confidential-smart-contracts/configure.md) on their FHE paths. The payment constructor checks code, the ERC-7984 interface, six decimals and the expected confidential protocol ID. Interface checks alone cannot distinguish a malicious implementation. Verify the factory, payment address and linked runtime bytecode against the intended deployment. A different factory can register arbitrary contracts that report compatible metadata.

A short-lived operator approval covers the holder's balance for that vault until expiry or revocation. The audited behavior of a third-party token must never be assumed. TierPact's vault exposes only one funding operation per participant with the source fixed to the submitting address and destination fixed to this vault. Payouts always draw from the vault and pay the original beneficiary. The token is trusted to return the actual transfer in the range from zero to the requested amount, to keep its ledger consistent and to respect ACLs. Donations stay in the vault and create no entitlement. Revoking a funding approval after submission has no effect on the recorded slot or pull claims.

## Price and accounting

Quantities and maximum prices enter in one proof as two encrypted 16-bit unsigned integers. Entry rejects empty proofs to prevent the handle-reuse path. Zama verifies the proof for this chain, vault and caller. A valid proof says nothing about the economic validity of a slot. The vault uses encrypted comparisons for quantity 1–100 and maximum 8, 10 or 12. Encrypted selections replace both invalid operands with zero **before** multiplication.

| Bound | Width |
| --- | --- |
| Sanitized product at most 100 × 12 = 1,200 | 16 bits |
| Eligible demand at most 8 × 100 = 800 | 16 bits |
| Deposit at most 1,200 × 1,000,000 = 1,200,000,000 base units | 64 bits after widening |
| Total possible deposits 9,600,000,000 base units | 64 bits |
| Total possible test supply 10,000,000,000,000 base units | 64 bits |

On submission the ERC-7984 transfer receives transient authorization for the requested ciphertext. The returned amount is recorded. Only a valid slot with exact funding contributes. A rejected public call rolls everything back, including the slot reservation. A confirmed zero or short payment consumes a slot. A 100-unit order capped at 12 exceeds the initial allotment and requires a top-up from another dedicated test account. An insufficient balance can yield zero even when the call succeeds.

For each price independently, add the full quantity if valid, fully funded and willing to pay that price. Test the three encrypted totals in order. At least 100 willing at 8 selects 8. Otherwise 60 willing at 10 selects 10. Otherwise one willing at 12 selects 12. If none qualify, the price is zero. Counting only the buyers willing to pay the highest price would miss the 100-credit offer.

A fill equals the whole quantity when the slot is valid, fully funded, the price is positive and the cap covers it. All other fills are zero. Each charge is fill × price × 1,000,000. Each original refund equals the actual deposit minus charge. The merchant's final entitlement equals the sum of all charges.

| Disclosed synthetic campaign | Eligible at 8 / 10 / 12 | Deposits | Tier | Fills A / B / C | Charges | Refunds | Merchant |
| --- | --- | ---: | ---: | --- | --- | --- | ---: |
| 40@10, 35@10, 24@8 | 99 / 75 / 0 | 942 | 10 | 40 / 35 / 0 | 400 / 350 / 0 | 0 / 0 / 192 | 750 |
| 40@10, 35@10, 25@8 | 100 / 75 / 0 | 950 | 8 | 40 / 35 / 25 | 320 / 280 / 200 | 80 / 70 / 0 | 800 |

A and B pay 150 less in the second sale. C pays 200 and the seller receives 50 more. Against a separate illustrative list-price benchmark of 1,200, the 800 total is lower by 400 (33.33%). All numbers are test units. These are two independent rounds and no order can be edited.

## Progress and recovery

```mermaid
sequenceDiagram
    participant B as Buyer
    participant V as Round vault
    participant T as tpUSD
    participant R as Any caller
    participant S as Merchant
    B->>T: Approve only this vault until expiry
    B->>V: Submit two encrypted handles and their proof
    V->>T: Pull sanitized encrypted maximum
    T-->>V: Return actual encrypted amount
    V->>V: Record slot and update three totals
    R->>V: Advance at or after deadline
    alt Completed strictly before cutoff
        loop One call per slot
            R->>V: Allocate next using frozen price
        end
        V->>V: Finalize receipts and grant final ACLs
        S->>V: Withdraw proceeds
        B->>V: Redeem one
        S->>V: Check in private attempt
        R->>V: Optionally publish final tier proof
    else Still incomplete at cutoff
        R->>V: Activate refund-only recovery
    end
    B->>V: Withdraw remaining refund
```

Creation requires a product of 1–120 bytes and a deadline in the next 30 days. Wallets are not unique identities. A participant can fill slots using multiple wallets. Invalid orders also consume public capacity. Sybil resistance and fair admission are pilot design questions.

The open stage permits entry only while chain time is strictly before the deadline. At the deadline any account may freeze the price using `advance()`. The next calls allocate exactly one slot each in original order. The final slot also releases the ACLs. Empty rounds finalize on closing. There are no payment transfers in this loop. Buyer financial outputs remain contract-only until completion. The seller cannot read any running total. Public time alone never sends a transaction.

If still unfinished at or after deadline + 86,400 seconds, the only successful advance enters irreversible recovery. No final allocation, tier proof, voucher, merchant payment or return to normal settlement is then possible. Recovery uses a separate encrypted claim initialized to the original **actual** deposit. This makes any provisional allocation irrelevant. A successful final allocation one second before the cutoff wins permanently.

Both withdrawal methods reduce the encrypted remaining liability by exactly the amount the token returned. The one-pass helper `distributeNextRefund()` uses the same beneficiary and remainder as a buyer pull. Pulls remain available after the helper passes a slot. Events identify attempts and can include zero transfers. To confirm a payment, examine the authorized remaining claim and wallet balance. At every step after completion, realized payouts plus outstanding claims equal admitted deposits. Recovery counts buyer payments only. A donation is outside this identity.

## Private access, spending and proof

Each stored handle retains vault access. The submitting wallet can read its inputs, funding indicator and actual payment. After readiness, only its holder can read the allocation, charge, refund, remaining claim and balance of credits. The merchant can read only the final aggregate, its remainder and the outcome of individual redemption attempts. ACLs on historical ciphertexts persist. Clearing a browser view cannot revoke a previous disclosure.

A spend always creates a new attempt tied to the vault, buyer and one-based counter. An encrypted comparison debits exactly one credit on success and zero at exhaustion. Remaining credits plus successful spends equal allocated credits. Anyone can see that an attempt happened. Buyer and seller can read its encrypted result. The seller can mark an existing attempt once using `fulfill`, including failures. Repeats leave state unchanged and produce no second event. Checking in only successful attempts could leak outcomes through merchant behavior. The UI encourages check-in for both. This marker cannot enforce service delivery. The client-side job can be run separately or repeated in another tab. A real service needs an independent idempotent delivery system, protected execution and disputes.

Only the dedicated final-tier handle is marked for public decryption. Its domain includes the vault address. A [same-block test](../tests/contracts/03-boundaries.js) closes two empty rounds at once and checks that one round's proof fails on the other even though both prices are zero. Publication binds an ordered list of exactly one stored handle to an ABI-encoded uint16 via `FHE.checkSignatures`. The verifier accepts one proof per ready round. A valid proof attests to that output under the KMS trust model. The verified source, deployment correspondence and transition history explain how the output was computed. On-chain verification can remain pending while buyers and merchant settle.

## Local test and measurement

Run `npm run test:contracts` with the locked dependencies. To print measurements in PowerShell run `$env:TIERPACT_MEASURE='1'` before the test and `Remove-Item Env:TIERPACT_MEASURE` afterward. On Linux run `TIERPACT_MEASURE=1 npm run test:contracts`. For a single case use `npm run test:contracts -- --grep "0x71e2"` to reproduce four seeded comparisons.

[The recorded run](../evidence/contracts.json) uses Hardhat's official cleartext host. The harness checks ACLs and signed local decryptions. Its test-only storage helper accesses the local host database to compare contract-only demand against the independent oracle. The helper checks chain 31337 and the cleartext marker. This harness cannot demonstrate real encryption or KMS availability. The application and public verifier have no such access.

The largest measured normal order consumed 2,358,224 HCU and reached depth 1,325,032. The local cap was 20,000,000 per transaction and 5,000,000 depth. A separate read of the [official BSC testnet executor](https://docs.zama.org/protocol/solidity-guides/foundry/reference/chains-and-rpc) at block 148941539 reported the same caps. To refresh, read `getHCULimitAddress()` on the executor and call `getMaxHCUPerTx()`, `getMaxHCUDepthPerTx()` and `getGlobalHCUCapPerBlock()` on the returned address. These are read-only checks. Public execution cost, operation pricing, relayer latency, service availability and full testnet settlement require their own measurements.
