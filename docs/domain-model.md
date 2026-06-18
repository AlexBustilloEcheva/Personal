# Domain Model

## Account

Represents a personal financial account.

- `id`: UUID
- `name`: display name
- `type`: `BANK`, `BROKER`, `CASH`, `SAVINGS`, or `OTHER`
- `currency`: ISO currency code, default `EUR`
- `initialBalance`: starting balance
- `createdAt`
- `updatedAt`

## Category

Represents a label used to organize transactions and budgets.

- `id`: UUID
- `name`: category name
- `type`: `INCOME`, `EXPENSE`, `TRANSFER`, or `INVESTMENT`
- `color`: optional UI color
- `icon`: optional UI icon label
- `createdAt`
- `updatedAt`

## Transaction

Represents a financial movement linked to an account and optionally to a category or import batch.

- `id`: UUID
- `accountId`: linked account
- `categoryId`: optional linked category
- `importBatchId`: optional linked CSV import batch
- `date`: movement date
- `description`: short description
- `rawDescription`: optional original description from import
- `amount`: positive numeric amount
- `type`: `INCOME`, `EXPENSE`, `TRANSFER`, or `INVESTMENT`
- `source`: origin of the movement
- `externalId`: optional external reference
- `rowHash`: optional deduplication hash for imported rows
- `notes`: optional free text
- `createdAt`
- `updatedAt`

In this phase, transaction amounts are stored as positive values. The `type` field defines the semantic direction, and dashboard calculations use `type` rather than the sign of `amount`. Enum-like fields are validated in the TypeScript API and stored as strings in SQLite.

## Budget

Represents a monthly spending limit for a category.

- `id`: UUID
- `categoryId`: linked category
- `month`: `YYYY-MM`
- `limitAmount`: numeric monthly cap
- `createdAt`
- `updatedAt`

## ImportBatch

Represents a CSV import attempt for a single account.

- `id`: UUID
- `source`: `GENERIC_CSV` or `TRADE_REPUBLIC_CSV`
- `accountId`: linked account
- `fileName`: original file name
- `status`: processing state of the batch
- `totalRows`: rows parsed from the file
- `importedRows`: rows created as transactions
- `skippedRows`: duplicate rows that were ignored
- `errorRows`: invalid rows
- `createdAt`
- `updatedAt`
