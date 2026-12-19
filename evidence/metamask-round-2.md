# TierPact · MetaMask round 2

**Passed on BNB Smart Chain Testnet, chain 97.** On 18 December 2026, two dedicated test accounts used MetaMask in Chrome with a locally served production build. The [round vault](https://testnet.bscscan.com/address/0x9A3707f2A5a3Be2017f332A10C8BCA0ac405FAdF) used the original deployed factory, test token and Zama testnet services. The user reviewed the wallet requests. The order deadline was 18:17:40 UTC.

**Public site warning.** MetaMask flagged the Vercel origin during a connection request. We cancelled that connection. This test covers the local build and live testnet contracts. It does not clear the warning. Keep the Vercel site disconnected pending review.

## Results

| Check | Observed result |
| --- | --- |
| Order | One encrypted order recorded. The buyer's authorized receipt confirmed full escrow. |
| Access | The temporary token operator permission expired. The private receipt locked automatically. |
| Settlement | The round reached Ready, with one of one slots allocated. The contract verified a public price of 10 tpUSD per credit. |
| Refund and proceeds | Each test account received its expected payout and had zero outstanding in its authorized receipt. The token events pointed to the intended recipients. |
| Redemption | The buyer and seller independently read the same successful first spend. The buyer had one fewer usable credit. |
| Merchant check-in | Attempt 1 was marked once. The app showed “Already checked in” and no repeat button. The local demonstration counted 9,592 primes through 100,000, matching an independent trial division calculation. |
| Public view | A wallet-free browser displayed the public events without private receipt values. The app shows only a recent window for new rounds. The links below preserve the full run. |

## Confirmed transactions

| Block | Sender | Method | Events | Gas in tBNB |
| --- | --- | --- | --- | --- |
| [149236112](https://testnet.bscscan.com/tx/0xba14d9beca02b0c9323c32d34fb7950a475565ab4bf3a463b1754d46f7dea1ee) | Seller | createRound | RoundCreated | 0.0002547901 |
| [149236992](https://testnet.bscscan.com/tx/0xefaf84ec6eaec00bd931f723b65187f6e00abcf25d77f9d1165d714f7edf1e5b) | Buyer | claim | ConfidentialTransfer | 0.0000377924 |
| [149237316](https://testnet.bscscan.com/tx/0x5bd66229d0753069fcad23058e8a6684840b1d06ec3fdc4fa60c537b1e7382cf) | Buyer | setOperator | OperatorSet | 0.0000046324 |
| [149237447](https://testnet.bscscan.com/tx/0x846284989a57d57153d9abb499ba4ffeb5501a3a6cea0e705cecec01aa7ef6b7) | Buyer | submitOrder | OrderRecorded | 0.0001593466 |
| [149240331](https://testnet.bscscan.com/tx/0x1870fd5e387242221977ed920d3e3c58afc12ab9de4c10fa9b7e55fcbfaff8f3) | Buyer | advance | PriceFrozen | 0.0000294171 |
| [149240691](https://testnet.bscscan.com/tx/0xa335df9129a5fd4c4c9f002f6abffde2a09fcc889605901d50f7e3f8b06e3413) | Buyer | advance | Allocated, Ready | 0.0000884742 |
| [149240984](https://testnet.bscscan.com/tx/0xb177e50dc555812c3dbfffa8face26d2ed527e88cf740c3a8b894c6c80584d63) | Buyer | publishTier | PublicDecryptionVerified, TierVerified | 0.0000390849 |
| [149241142](https://testnet.bscscan.com/tx/0xa97f0701e3d689cf8e8206d63a678babe62df9b931eee77b765da12455648781) | Buyer | withdrawRefund | RefundSent | 0.0000480845 |
| [149241217](https://testnet.bscscan.com/tx/0x9710cc0890ae4dc1d8d1d3f9fd937e9e373c8cc1bd880eafb061efc7693d78cd) | Buyer | redeemOne | Redeemed | 0.0000306214 |
| [149241485](https://testnet.bscscan.com/tx/0x99d0f58de76d185be814c02ee274e22d5e1437b16024b86bd6db1e6fedcab51b) | Seller | withdrawProceeds | ProceedsSent | 0.0000502191 |
| [149241672](https://testnet.bscscan.com/tx/0xa8883152f136bfcffb12fbbae3917e842e04a03ce1b5193a4d52d14f05467453) | Seller | fulfill | CheckedIn | 0.0000050472 |

The 11 calls cost **0.0007475099 tBNB** in total. Seller gas was 0.0003100564 tBNB and buyer gas was 0.0004374535 tBNB. The initial two testnet funding transfers cost an additional 0.0000042 tBNB. These figures are separate from the 44 transactions in the [two original showcase rounds](bsc-receipts.json).

Each receipt was checked against its canonical block and target contract. Each transaction had zero native transfer value. A second endpoint confirmed the final state at block 149241903, including the checked-in flag, a single redemption attempt and the expired operator permission. The test accounts' remaining balances plus their gas charges matched their original funding.

Public receipts prove that the calls ran. Private payout amounts and successful spends required separately authorized reads. The report omits decrypted receipt values and signatures. The compute job runs locally in the browser.
