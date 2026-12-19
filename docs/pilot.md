# Would teams pool compute orders?

**Proposed study.** Would a startup that declines to share its maximum price in a group worksheet place an encrypted order instead? Invite one independent compute reseller and three startup procurement leads. The [recorded rounds](../evidence/README.md) used fictional orders. No customer research or paid sales have taken place.

## Run the comparison

1. **Explain [visibility](privacy.md).** Addresses, timing, attempts and check-ins are public. At settlement anyone can decrypt the final tier. The seller can divide proceeds by a positive price to learn filled volume. Known orders can expose another buyer's quantity.
2. **Assign fictional orders privately.** Keep each buyer's quantity, ceiling, offer and deadline identical across routes. Start two buyers with the shared worksheet and one with TierPact. Reverse the split in the next group.
3. **Ask each buyer privately.** “Would you place this order through this route? Why?” Record both choices before sharing any rows. Accept refusals. Distinguish budget privacy from visible membership, wallet friction and vendor trust.
4. **Test comprehension separately.** Try the [two disclosed cases](differentiation.md) below without a wallet. After the [wallet release checks](production.md), invite willing testers to run the 100-credit case with dedicated accounts, free gas and valueless tpUSD on chain 97. Each person reviews their own requests and checks their own receipt.

## Can the reseller afford the discount?

The [vault](../contracts/RoundVault.sol) counts funded demand at each price. It requires 100 credits at 8, otherwise 60 at 10, otherwise one at 12. If none qualify, buyers can reclaim their deposits. Each row is a separate synthetic round in test units.

| Orders at their ceilings | Filled | Unit price | Buyer refunds | Seller gross |
| --- | ---: | ---: | ---: | ---: |
| A 40 at 10, B 35 at 10, C 24 at 8 | 75 | 10 | C gets 192 | 750 |
| A 40 at 10, B 35 at 10, C 25 at 8 | 100 | 8 | A gets 80, B gets 70 | 800 |

One extra credit requested brings **25 more credits into the sale**. C pays 200 and A and B pay 150 less together. The seller gains 50 in gross receipts. At a constant delivery cost of `c` per credit the gain is `50 − 25c` before other incremental costs. At `c = 2` it disappears.

**Check the downside.** If all 99 already qualify at 10 and one more brings the sale to 100 at 8, gross receipts fall from 990 to 800. Ask the seller to cost both mixes privately against ordinary sales. Decline the campaign if the fixed tiers are unsustainable.

**Business model to test.** The prototype charges no fee. Ask whether the reseller would pay a flat monthly subscription to manage recurring campaigns and reconcile fulfillment. Hypothetically, four favorable rounds at `c = 1.2` generate `4 × (50 − 25 × 1.2) = 80` extra units. A fee of 40 leaves 40 before support and other overhead. These illustrative units have no monetary value.

## Decide whether to repeat

The facilitator uses these proposed thresholds to decide on a second group. Three buyers cannot establish market demand.

| Question | What the facilitator tallies | Proposed minimum |
| --- | --- | --- |
| Does privacy change intent? | Of three buyers, count both routes, neither, worksheet only and TierPact only | More TierPact-only than worksheet-only responses, with at least one citing budget privacy |
| Can buyers interpret the result? | Buyers who explain C's exclusion at 99 and identify the two refunds at 100 unaided | 3 of 3 |
| Does the workflow work? | Of willing testers, count funded orders and unassisted refund claims with privately confirmed zero remainder | Three funded orders in the 100 case and both refunds confirmed |
| Would the seller return? | Willingness to schedule another campaign after the downside and subscription discussion | One explicit yes and a viable cost estimate |

With consent retain only aggregate counts and broad reasons. Omit identities, wallet links, bids and receipts. Mark skipped checks untested. Investigate missed targets before expanding. Stop on a warning, unexpected participant, disclosure or accounting discrepancy and follow the [recovery plan](production.md).
