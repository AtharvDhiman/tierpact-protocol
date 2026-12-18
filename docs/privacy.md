# What each party learns

| Reader | Outputs |
| --- | --- |
| Public | Terms, contract code, buyer addresses, slots, order and advance times, cursor, attempts, check-in markers and the final price once proven |
| Each buyer | Their inputs, funding and actual deposit, final fill, charge, refund and remainder, credits and their redemption results |
| Seller | Final aggregate and remaining proceeds, plus results for voucher attempts in this vault |
| Vault | Operates on authorized handles. It has no application decryption secret. |
| Scenario viewer | All deliberately public synthetic rows. The lab cannot submit an order. |

```mermaid
flowchart LR
  B[Buyer browser] -->|Encrypted values and input proof| V[Isolated round]
  V -->|Transient transfer grant| T[ERC-7984 test asset]
  T -->|Actual transferred handle| V
  V -->|Persistent scoped permissions| A[Zama ACL]
  B -->|Wallet permit| K[Relayer and KMS]
  M[Merchant] -->|Wallet permit| K
  A --> K
  K -->|Authorized receipt| B
  K -->|Aggregate or spend result| M
  V -->|Final tier handle only| P[Public proof]
  P -->|Verified on chain| V
```

## Boundaries and retention

Use synthetic test data only. The wallet encrypts in the live browser path through the SDK, with no TierPact order API. The app keeps previews and decrypted results in component memory. The order preview is discarded on navigation and wallet/session changes. A successful read lasts up to two minutes, with manual re-lock, and account, disconnect and chain events reset the session. Late results belong to the previous session. The SDK obtains a fresh one-contract permit per read, with a one-day protocol validity window and in-memory storage. A new attempt lookup can request another signature. The display timeout does not invalidate a signed permit or revoke existing ACLs.

Do not store plaintext, approvals or permits in local storage, query parameters or evidence. The SDK runs with telemetry disabled. Transaction hashes and public addresses are visible indefinitely. The deployment runner persists public checkpoints and uses separate encrypted test keystores. No local keys, account stores, development harness endpoints or private SDK responses belong in the released SPA. A wallet extension, browser history, hostile script, screenshot, network provider or a participant voluntarily sharing their own information can still disclose information. The synthetic scenario and loopback rehearsal are public exercises. The latter sends test values to a local cleartext development chain and cannot be used for private purchasing.

The ERC-7984 grant is an operator permission on the entire balance for a limited time. The vault code restricts spending to the caller's one order. Check the vault's code, factory and chain before granting. Revoke promptly. Invalid or underfunded submissions can use up a slot even if the payment is zero. A reverted call cannot. The public record includes attempts of zero value.

## Trust and remaining risks

- **Inference.** There is no anonymity. Time, gas, funding and membership patterns, repeated rounds, known orders, public outcomes, seller receipts, collusion and small samples can reveal ranges or exact values. If a seller divides proceeds by the price they learn filled volume. A single buyer round can expose that buyer's volume. Check-in behavior can reveal success. Check both outcomes consistently.
- **Participants.** One address is one slot. Unrestricted participation allows duplicate identities and slot exhaustion. The seller can make competing offers, refuse delivery or join under other addresses. The test faucet is capped globally and susceptible to exhaustion. A real pilot needs an agreed enrollment policy.
- **Protocol.** Trust the configured asset, network finality, input verifier, coprocessors, ACL, KMS and relayer availability. A KMS proof binds the reported price to a handle. Validate deployed code and settlement history separately. A compromised frontend or wallet can disclose a buyer's request before encryption. Public wraps and approvals can reveal timing and values. This project uses uniform initial grants without wrapping.
- **Liveness.** After a missed deadline anyone may send an advance transaction. An incomplete round after the grace period is recoverable through a transaction. This still needs gas, BSC and functioning token operations. Persistent claims have no sweep. Direct donations are outside the ledger and may be stranded.
- **Delivery.** Vouchers here demonstrate a local prime-count computation. The merchant can check an attempt once on chain. The browser action cannot guarantee service, prevent parallel off-chain execution, provide an SLA or mediate a dispute. A real service needs authenticated, durable idempotent delivery keyed by chain, vault, buyer and attempt, recourse for outages and an independently reviewed settlement policy.

No audit or commercial validation has taken place. Mainnet is deliberately blocked. Before any production redesign, validate lawful use and licenses, token governance and wrap economics, minimize metadata leakage, review the protocol and dependencies independently, test failure recovery and fees under load, and establish operational monitoring and incident response. There is no universal viewer account.
