# Why count eligible demand three times?

A seller wants to fill a larger order. Buyers want a lower price. Asking three competing startups to send a coordinator their quantities and maximum prices creates a third problem. The coordinator learns how much compute each startup expects to need and how much room it has to negotiate.

## Related work

The following comparisons use each project's own public description, checked on 17 December 2026. They describe design choices. No competing deployment was tested.

| Project | What the group decides | Buyer and seller workflow |
| --- | --- | --- |
| [Quorum402 on ETHGlobal](https://ethglobal.com/showcase/quorum402-8tf0t) | Whether enough distinct payers commit to an x402 resource before expiry. The project also discusses tiered offers. | Its Hedera testnet example uses a resource server and an indexed view of participation. A successful quorum releases funds to the seller. If the quorum fails, payers can recover funds. |
| [GroupDeal README](https://github.com/tanka420/group-deal#readme) | Which published tier a campaign for a digital product reaches. | Its Arc testnet workflow uses USDC commitments, contract allocations and claims. It includes license terms, delivery tracking and a dispute process. |
| TierPact | Which price has enough units from fully funded buyers willing to pay that specific price. | A Zama vault evaluates encrypted quantities and ceilings. A buyer can be excluded at one candidate price and supply the deciding unit at another. Eligible buyers receive private test credits. The product demonstrates a browser job, with commercial fulfillment outside scope. |

The shared pattern is conditional purchasing. TierPact's design question is how to make the condition depend on information buyers have a reason to withhold. A public enrollment count cannot tell a seller how many units can pay 10. A public volume counter could leak order sizes when observers compare successive updates. The vault keeps all three demand totals private, including from the seller.

## The deciding unit

In the [executable examples](../packages/core/index.ts), A and B request 40 and 35 credits at a maximum of 10. C caps the price at 8. With C requesting 24, demand at 8 is 99. Only 75 can pay 10. C gets 192 back.

In a separate round, C requests 25. Dropping C from consideration after testing 10 would miss a feasible sale. The [vault](../contracts/RoundVault.sol) also counts C at 8, so all 100 qualify. A and B pay 600 combined for their original 75, down from 750. C pays 200. The seller receives 800 in total.

The 150 refund measures unused escrow. The 400 difference compares 800 with a hypothetical 1,200 list bill for 100 credits at 12, or 33.33% below that benchmark. All amounts use valueless tpUSD. Neither number measures observed customer savings.

## Proposed pilot

**Hypothesis.** A startup procurement lead who declines to put a maximum price in a shared worksheet will still submit an order if the vendor can settle it without receiving that ceiling.

1. Invite an independent compute reseller to opt into a test campaign with the three published tiers and a fixed deadline. Ask whether the additional qualifying volume would justify the lower unit price at its own cost of supply. The model raises revenue by 50 while adding 25 credits of delivery, which could reduce margin.
2. Invite three startup buyers to try two exercises in alternating order. Use assigned fictional budgets and test units in both. Offer the same terms via a shared worksheet and via TierPact. Allow participants to decline either exercise. Explain visible wallet metadata and small-group inference first.
3. With consent, tally how many would submit through each route, how many can explain an exclusion and how many can recover a refund without help. Ask anyone who declines which disclosure, wallet step or term caused the decision. Keep aggregate counts and voluntary comments without wallet addresses or order values.
4. Treat an increase in participation with correct receipt interpretation as a reason for a larger test. If participation is unchanged, investigate whether wallet friction, vendor trust or an unsuitable discount outweighs privacy. A three-buyer rehearsal cannot establish market demand.

A seller subscription for managing repeated campaigns is a possible business model to test separately. The prototype charges no platform fee. No vendor, buyer, paid inventory or commercial result is claimed.
