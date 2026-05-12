# Rigo Collect API Tester

Internal testing dashboard for the Rigo Collect Merchant API staging environment. This app is designed to let operators and developers exercise documented endpoints from a clean UI instead of using Postman.

## What it does

- Tests the unauthenticated health endpoint
- Fetches business accounts and exposes copyable account IDs
- Lists, creates, and looks up sub-accounts
- Fetches payout banks, resolves beneficiary accounts, calculates payout fees, and initiates payouts after confirmation
- Lists transactions with filters and looks up transactions by reference
- Shows both polished result cards and raw JSON for every request

## Supported modules

- Health
- Accounts
- Sub-Accounts
- Payout
- Transactions

## Local setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Environment

Create a local env file if you want to override the staging base URL:

```bash
cp .env.example .env.local
```

Available variable:

```bash
NEXT_PUBLIC_RIGO_API_BASE_URL=https://baas-staging-api.rigofinance.com/v1
```

## Direct authentication workflow

1. Launch the app.
2. Open **Settings** in the app.
3. Paste your `clientId` and `clientSecret`.
4. Save the credentials in the browser.
5. Use the Health page without authentication, or test authenticated endpoints with direct bearer-token calls from the browser.

The app fetches a bearer token from `POST /v1/auth/token` directly in the browser, caches it for roughly one hour, and refreshes it as needed.

## Notes

- This tool is for staging and internal testing only.
- Payout initiation includes a confirmation step because it sends a live request to the staging payout endpoint.
- Health is called directly from the browser.
- Authenticated requests are also called directly from the browser with `Authorization: Bearer <accessToken>`.
- Because this mode uses direct calls, saved credentials live in browser local storage until you clear them from Settings.
