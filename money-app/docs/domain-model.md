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

Represents a financial movement linked to an account and optionally to a category.

- `id`: UUID
- `accountId`: linked account
- `categoryId`: optional linked category
- `date`: movement date
- `description`: short description
- `amount`: signed amount
- `type`: `INCOME`, `EXPENSE`, `TRANSFER`, or `INVESTMENT`
- `source`: origin of the movement
- `externalId`: optional external reference
- `notes`: optional free text
- `createdAt`
- `updatedAt`

In this phase, expense transactions are normalized as negative amounts in storage, while dashboard calculations use the expense absolute value. Enum-like fields are validated in the TypeScript API and stored as strings in SQLite.

## Budget

Represents a monthly spending limit for a category.

- `id`: UUID
- `categoryId`: linked category
- `month`: `YYYY-MM`
- `limitAmount`: numeric monthly cap
- `createdAt`
- `updatedAt`
