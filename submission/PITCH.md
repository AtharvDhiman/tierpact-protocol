# TierPact

**Buy together. Keep budgets private.**

## One line

TierPact lets competing startups pool compute orders and earn one volume rate while keeping each quantity and price ceiling private.

## Short pitch

At 99 requested credits, the third startup gets a refund. At 100, all three get the lower price. The extra credit changes who can afford to participate. TierPact checks each price against the encrypted orders that can actually pay it. The vendor gets a single settlement, and each buyer can check their own bill.

## 100 words

Three competing AI startups want a volume rate on compute credits. Their quantities reveal growth plans. Their price ceilings reveal bargaining room. TierPact uses Zama to compare encrypted, funded orders against three prices. At 99 requested credits, only 75 qualify at 10 tpUSD. Add one credit and all 100 qualify at 8. Buyers get private receipts, refunds and redeemable test credits. The seller learns final proceeds. Anyone can advance settlement and verify a signed decryption of the final tier. Explore the disclosed examples without a wallet. The local prototype simulates compute. Both example rounds settled on BNB Smart Chain testnet.

## 250 words

A startup can negotiate a better compute rate with two rivals. Would it send them a spreadsheet showing how many credits it needs and how much it can afford? TierPact lets each buyer commit both numbers privately.

The vault fixes three prices. One eligible credit costs 12 tpUSD, 60 unlock 10, and 100 unlock 8. Buyers encrypt orders with Zama. A Solidity vault checks what the confidential token actually transferred. Only valid, fully funded orders count.

The vault counts demand three times. A buyer who caps spending at 8 cannot help unlock 10 but can still help unlock 8. In the first example, 99 credits are requested. Two startups buy 75 at 10, while the third gets its 192 deposit back. In a separate example the third buyer requests one more credit. All 100 now qualify at 8. The first two buyers receive refunds totaling 150, and the seller earns 50 more.

Anyone can advance settlement. Buyers see their own receipts and redeem individual test credits. The seller sees aggregate proceeds and can check individual redemption attempts. A public proof confirms the final price. Wallets and timing remain visible, and small groups can reveal clues.

Try both examples in the browser without a wallet. The local harness tests settlement in cleartext. Both rounds settled on BNB Smart Chain testnet. The credits illustrate redemption through a browser task. They carry no commercial value. The next experiment would invite an independent vendor and three startups to compare participation with a shared spreadsheet.

## What was built during the event

The project began in an empty workspace on 17 December 2026. Original work includes the [pricing oracle](../packages/core/index.ts), [round factory](../contracts/RoundFactory.sol), [vault](../contracts/RoundVault.sol), [capped test token](../contracts/TierPactUSD.sol), [typed client](../packages/sdk/client.ts), [interactive lab](../apps/web/src/Explore.tsx), [round and receipt screens](../apps/web/src/Desk.tsx), tests and deployment tooling. Zama supplies the encrypted primitives and SDK. OpenZeppelin supplies the ERC-7984 implementation.

## Stack

- Solidity, Zama FHEVM, OpenZeppelin Confidential Contracts and a six-decimal test token called TierPact Test USD (tpUSD).
- TypeScript, React, Vite, ethers, the Zama SDK and a browser wallet for BSC testnet.
- Hardhat on local chain 31337, Node's test runner and Playwright. Public deployment on BNB Smart Chain testnet, chain 97.

## Fit for Zama Confidential Onchain Finance

| Judging question | What to inspect |
| --- | --- |
| Why confidentiality matters | A shared order sheet can reveal expected compute demand and negotiating limits. [Compare the workflows](../docs/differentiation.md). |
| What stays encrypted | The vault evaluates order validity, funding, tier eligibility, charges, refunds and credits. Only a dedicated final tier is eligible for public decryption. Wallet activity stays observable. |
| Does the flow work? | Both rounds settled. Inspect the [public proofs](../evidence/bsc-verified.json) and [controlled checks](../evidence/README.md) separately. |
| Can a buyer understand the outcome? | Switch between 99 and 100 in Explore, open C’s receipt, then lower A’s and B’s ceilings to 8 in the 99 example to see a full refund for everyone. |
| What stands between this and mainnet? | Independent review, measured encrypted execution on the target network, asset controls, inference analysis and enforceable delivery terms remain open. |

## Pilot and roadmap

1. Run a usability review of the browser signing flow using dedicated test wallets. Test whether buyers understand operator expiry and private receipt access.
2. Invite one independent reseller and three startup buyers to run the [opt-in comparison](../docs/differentiation.md#proposed-pilot). Test whether more buyers would submit orders and whether the seller can justify the extra volume.
3. Before any commercial use, assess repeated rounds and collusion, seek an independent audit, establish asset and key management controls, and design enforceable delivery, refunds and disputes.

## Limits

Eight slots per round. One wallet can hold one order, and a person can control multiple wallets. A seller may infer order details from proceeds and public activity. The design depends on Zama services and token behavior. The browser exercise supplies no paid compute, availability guarantee or dispute resolution. The local harness cannot establish cryptographic privacy or public-network performance.
