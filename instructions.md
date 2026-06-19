# Submission Instructions - Solana Native Subscriptions Code Sample

## Current status

- Status: local package prepared; validation must pass before submission.
- Listing URL: <https://superteam.fun/earn/listings/technical-demo-solana-native-subscriptions-and-allowances-code-sample/>
- Local folder: `C:\Users\glore\Desktop\new targets\codex VWIX\bounty-superteam-solana-subscriptions-demo-2750`
- Expected public repo name: `solana-agent-subscription-demo`
- Payout pool: `2,750 USDG`.
- Tracker count after validation: `250 USDG`, because places 2-10 each pay `250 USDG` and this is competitive.

## Validate locally

Open PowerShell:

```powershell
cd "C:\Users\glore\Desktop\new targets\codex VWIX\bounty-superteam-solana-subscriptions-demo-2750"
npm install
npm run validate
```

Expected result:

- TypeScript build succeeds.
- `dist\agent-subscription-demo.json` is written.
- `dist\usage-charges.csv` is written.
- Vitest tests pass.

## Publish repository

After validation passes:

```powershell
gh repo create solana-agent-subscription-demo --public --source . --remote origin --push --description "Usage-metered AI agent subscription demo using Solana native subscriptions and allowances"
```

If GitHub says the repo already exists:

```powershell
git remote add origin https://github.com/JahnuNyamu/solana-agent-subscription-demo.git
git branch -M main
git push -u origin main
```

Public repo link to submit:

```text
https://github.com/JahnuNyamu/solana-agent-subscription-demo
```

## Submit on Superteam Earn

1. Open <https://superteam.fun/earn/listings/technical-demo-solana-native-subscriptions-and-allowances-code-sample/>.
2. Sign in.
3. Make sure your payout wallet/profile is configured.
4. Click the submit button.
5. Paste the public GitHub repo link:

```text
https://github.com/JahnuNyamu/solana-agent-subscription-demo
```

6. If there is a description field, paste:

```text
I built a TypeScript demo for a usage-metered AI agent subscription using Solana native subscriptions and allowances. The repository prices usage events against a daily USDC allowance cap, derives the real plan/subscription/subscription-authority PDAs with @solana/subscriptions, and encodes representative createPlan, subscribe, and transferSubscription instruction data using the official client. It includes a clear README, runnable npm scripts, JSON/CSV demo outputs, and tests.
```

7. Submit.
8. Save the Superteam confirmation URL or screenshot.

## Tracker update after submission

Open:

`C:\Users\glore\Desktop\new targets\codex VWIX\outputs\submission_tracker\bounty_submission_tracker.xlsx`

Update the row for `bounty-superteam-solana-subscriptions-demo-2750`:

- `Submission Status`: `Submitted`
- `Payment Status`: `Awaiting Judging`
- `Date Submitted`: today's date
- `PR URL / Submission URL`: `https://github.com/JahnuNyamu/solana-agent-subscription-demo`
- `Notes`: paste any Superteam confirmation URL.
