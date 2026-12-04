# Merchant Feature Decommission Design

## Intent

Remove the unused Merchant payment gateway end to end, including its stored data, without affecting member Cryptomus deposits, the SMM API, or other platform features.

## Goals and non-goals

- Remove Merchant user/admin pages, navigation, APIs, checkout, gateway webhooks, Merchant-only logging/metrics, and public Merchant documentation.
- Remove Merchant Prisma models and relations, and add a PostgreSQL migration that permanently drops their tables.
- Preserve Cryptomus settings and transactions used for member deposits, including the Cryptomus merchant ID and payment credentials.
- Stop generating and exposing Merchant trace logs, but retain existing MongoDB trace documents for audit history.
- Do not change member deposits, the SMM API, or unrelated admin dashboards and logging.

## Approaches

1. Disable the Merchant interface and endpoints while retaining Prisma models and historical data. This avoids data loss but leaves the Merchant backend schema behind.
2. Remove the feature and its Prisma models, and drop its tables with a migration. This fully decommissions Merchant and matches the request to remove it through the backend, at the cost of permanently deleting Merchant history.

Selected: approach 2. The user explicitly chose deletion of the existing Merchant data.

## Constraints and implementation calls

- Remove only Merchant-specific database models/tables: `MerchantWallet`, `MerchantWithdrawalSetting`, `MerchantAccount`, `MerchantWebsite`, `MerchantTransaction`, `MerchantWithdrawal`, and `MerchantGatewaySetting`.
- Keep `CryptomusSetting` and `CryptomusTransaction`; their merchant ID fields support the separate member deposit flow.
- Remove Merchant-only gateway helper code while preserving any shared Cryptomus behavior used by deposits.
- Remove Merchant chart/log references without changing other statistics or trace types.
- There are no existing Prisma migrations in the repository; add a focused SQL migration that drops the Merchant tables in foreign-key-safe order.
- Regenerate the Prisma client and validate the application and focused tests.
