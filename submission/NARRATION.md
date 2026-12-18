# Three-minute walkthrough

Silent, captioned Chromium walkthrough. Use the lines below as a voice script. All orders shown are synthetic. Hardhat is a cleartext development host.

The shots labeled BSC Testnet are stills from the read-only app on chain 97. The two vaults executed real encrypted transactions with zero-value test tokens. Individual receipts and account switches are shown only on Hardhat. The disclosed example inputs are separate from the proof of a final tier.

Round #0 · 10 tpUSD · [Order transaction](https://testnet.bscscan.com/tx/0x1f6d1e5b030b677913c1b6b8266a38e0103e2458f5b5835afb75ca3768fe2674) · [Tier proof](https://testnet.bscscan.com/tx/0xa44c44952737e03e399b45f69dd382ea45e5bda75c4d2b37b55eacbefa2690e4)

Round #1 · 8 tpUSD · [Order transaction](https://testnet.bscscan.com/tx/0x7cd2eb4e18e831079e077e7ad7e1f59bb5959bef871b00a902883cf9875c015b) · [Tier proof](https://testnet.bscscan.com/tx/0x94c70440b649811f3e9f7bffddcefec48667ae646f1e12f10b1a349a4814b827)

| Time | Screen action | Narration |
| --- | --- | --- |
| 00:00–00:08 | Open TierPact and try the demo | Three competing startups want a volume rate. None wants to share a budget spreadsheet. |
| 00:08–00:15 | Focus on the tiers | TierPact checks three prices independently. Only fully funded orders willing to pay that price count. |
| 00:15–00:23 | Read the synthetic buyer table | At 99 requests, 75 fill at 10 each. C caps the price at 8 and gets all 192 back. |
| 00:23–00:30 | Increase C by one | Raise C from 24 to 25. The group now qualifies for 8 per credit. |
| 00:30–00:38 | Inspect the new totals | All 100 fill. A gets 80 back and B gets 70. The seller receives 800 test units. |
| 00:38–00:44 | Open the synthetic receipt | The 150 refund comes from escrow. The difference from a 1,200 list price is 400. |
| 00:44–00:52 | Read the 99-credit testnet round | On BSC testnet, Zama processed encrypted orders. The first vault proves a final price of 10 tpUSD. |
| 00:52–01:00 | Choose Buyer A on Hardhat | Now a local rehearsal with no confidentiality. Each test buyer can claim 1,000 tpUSD once. |
| 01:00–01:08 | Grant operator access and submit | A requests 40 at a ceiling of 10. A short operator grant lets this vault pull the deposit. |
| 01:08–01:16 | Record B and C in separate accounts | B requests 35 at 10. C requests 25 at 8. A public confirmation alone cannot prove funding. |
| 01:16–01:24 | Jump to the local deadline | A visitor can freeze the price and process the next slot. The seller has no veto. |
| 01:24–01:30 | Publish the proof | The vault can already pay. A separate proof reveals just the final tier, here using the local host. |
| 01:30–01:39 | Read the 100-credit testnet round | On BSC testnet, the second vault proves 8 tpUSD. Anyone can check the order receipts without a wallet. |
| 01:39–01:48 | Switch to A and unlock | Back in the local rehearsal, A unlocks a receipt. A deposited 400 and owes 320 for 40 credits. |
| 01:48–01:56 | Withdraw and reopen the receipt | A withdraws 80. The balance now distinguishes a completed payment from a pending refund. |
| 01:56–02:04 | Spend a credit | One redemption leaves 39 usable credits. A failed spend would debit zero. |
| 02:04–02:14 | Switch to the seller | The buyer view locks. The seller can read the final 800, withdraw it and check an attempt. |
| 02:14–02:24 | Check in and compute | A successful check-in runs a browser sieve. It finds 9,592 primes through 100,000. This is a demo job. |
| 02:24–02:33 | Create another local round | A second local round stalls. B deposits 200 and the 24-hour grace period expires before settlement. |
| 02:33–02:42 | Activate recovery and withdraw | All 200 deposited go back to B. The seller gets zero. No credits survive recovery. |
| 02:42–02:51 | Inspect the public transaction links | BscScan links show each testnet payout attempt, check-in and tier proof. Private amounts stay hidden. |
| 02:51–03:00 | Return to Explore | A first pilot could test pricing with a compute vendor. Buy together. Keep budgets private. |

## Before publication

The recording shows public BscScan links. It omits the live wallet prompt and testnet private decryption screens. Use an authorized test identity for any additional footage. Check the cut again after editing.

For a human narration recorded as voice.wav, run this from the repository root.

```sh
ffmpeg -i submission/TierPact-rehearsal.mp4 -i voice.wav -map 0:v -map 1:a -c:v copy -c:a aac -af apad -t 180 -movflags +faststart submission/narrated.mp4
```
