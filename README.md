# NairaRoute Guard

**Cash out USDC on Stellar without the surprises.**

Built for **Stellar Hacks: Full Orbit** (Dec 2026) by ajaha ([@ajah_elube](https://x.com/ajah_elube)), who writes about Web3/fintech in Nigeria and runs NairaExit, a USDT-to-naira cash-out comparison resource.

## The problem

Nigerian freelancers and creators increasingly get paid in stablecoins. The loss happens at cash-out:

- The **headline rate** hides percentage + fixed fees, so what lands in the bank is less than expected.
- **Expired quotes** and rate movement between quote and settlement.
- **Wrong or missing memos** and mistyped destination addresses — irreversible on Stellar.
- **P2P/OTC scams**, especially WhatsApp vendors offering the "best" rate.

## What it does

1. **Route comparison by net naira** — enter the amount and each provider's real quoted rate/fees (Stellar anchor SEP-24, exchange P2P, OTC vendor, DEX path payment + off-ramp). Routes are ranked by naira actually received and effective rate, not headline rate. Example rates in the demo are editable placeholders, clearly labelled — not live quotes.
2. **Pre-send safety check** — weighted checklist (memo confirmation and address verification weigh most) with a safety score that says "do not send yet" below 80.
3. **Verifiable Stellar proof** — creates throwaway testnet accounts in the browser, funds them via Friendbot, and submits a real payment on Stellar testnet carrying the receipt ID as the transaction memo. Anyone can verify the hash on Stellar Expert.
4. **Shareable receipt** — amount, best route, net naira, effective rate, safety score and the on-chain proof link.
5. **Account lookup** — check any Stellar public key's balances via Horizon.

Secret keys are generated ephemerally in the browser for testnet only, never stored or transmitted. The app never asks for a mainnet secret key.

## Run it

```bash
npm test          # unit tests for the route maths (no dependencies)
npm run dev       # serves the app at http://localhost:8080
```

Then open the page and click **Run testnet payment proof**. It needs internet access to Horizon testnet and Friendbot.

## How Stellar is used

- `@stellar/stellar-sdk` for keypair generation, transaction building/signing and submission.
- Horizon testnet (`horizon-testnet.stellar.org`) for account loading, submission and balance lookup.
- Friendbot to fund demo accounts.
- Transaction **memo** carries the receipt ID, binding the off-chain quote/safety check to an on-chain, publicly verifiable record.

## Verified testnet proof

A payment produced by this exact flow on 25 Dec 2026:
[`4adb6ba4e74c74fa7287a564a7adce90cb38a7a0e6f82beeb3b5bfd4d5c7544a`](https://stellar.expert/explorer/testnet/tx/4adb6ba4e74c74fa7287a564a7adce90cb38a7a0e6f82beeb3b5bfd4d5c7544a) (memo `NRG-20261225122305`, ledger 6435546).

## Roadmap

- Live SEP-24 anchor quotes (SEP-1 discovery, SEP-10 auth, SEP-38 pricing) for Nigerian NGN anchors.
- SEP-38 / DEX path-payment quotes pulled directly from Horizon.
- Freighter wallet connect for mainnet sends with the same safety gate.
- Receipt verification page: paste a tx hash, see the route + safety score that produced it.

## Honest scope

Demo rates are examples, not live market data. The testnet payment is 1 XLM between throwaway accounts; no real USDC or naira moves. The safety score is guidance, not a guarantee.

MIT licensed.
