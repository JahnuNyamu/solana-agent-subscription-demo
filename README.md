# Solana Agent Subscription Demo

This is a technical demo for the Superteam Canada bounty:

https://superteam.fun/earn/listings/technical-demo-solana-native-subscriptions-and-allowances-code-sample/

## Idea

AI agents and SaaS workers need a way to charge users for actual usage without taking custody of a full wallet balance. This demo models a support-agent operator that charges a customer in USDC for completed AI work.

The flow uses Solana native subscriptions and allowances:

1. The merchant creates a plan with a daily USDC cap.
2. The subscriber initializes a `SubscriptionAuthority` PDA for the USDC mint.
3. The subscriber accepts the plan terms.
4. A whitelisted billing operator pulls only metered usage through the subscription.
5. The customer can cancel, and the merchant can sunset the plan.

## What the Code Runs

The demo does three concrete things:

- prices usage events against a daily allowance cap,
- derives real PDAs with `@solana/subscriptions`,
- encodes representative `createPlan`, `subscribe`, and `transferSubscription` instruction data with the official client package.

It intentionally does not require a private key. The addresses are public demo addresses so judges can run the sample without wallet setup.

## Run

```bash
npm install
npm run validate
```

Outputs:

```text
dist/agent-subscription-demo.json
dist/usage-charges.csv
```

## Files

```text
src/addresses.ts   Demo addresses and mint constants
src/model.ts       Pricing, PDA derivation, instruction data encoding, manifest build
src/demo.ts        CLI writer for JSON and CSV outputs
test/model.test.ts Validation tests
```

## Why This Matters

Subscriptions are not only for monthly SaaS plans. The same primitive can make AI-agent work safer:

- users grant a capped allowance rather than a blank approval,
- operators can pull exactly what the metering layer computed,
- billing terms are visible and consented to on-chain,
- the plan can whitelist pullers and destination accounts,
- the customer keeps cancellation control.

This creates a practical pattern for autonomous services: agents can sell useful work without requiring customers to prepay a custodial balance or sign every micro-charge.
