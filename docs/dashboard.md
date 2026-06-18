# Dashboard

The dashboard is range-based and separates day-to-day cash flow from investments.

## POC business rules

- `INCOME` counts as visible income in this POC.
- `EXPENSE` counts as visible spending.
- `INVESTMENT` is shown separately and does not affect income, expenses, savings or saving rate.
- `TRANSFER` is still supported, but in the current POC it should be rare.
- `amount` is always stored as a positive number.

For the current POC, a single Trade Republic account is imported, so the app treats:

- `Incoming transfer from ...` as `INCOME`
- `Google Pay Top up` as `INCOME`
- `Outgoing transfer for ...` as `EXPENSE`
- `Interest payment` as `INCOME` with category `Inversión`

When additional user-owned accounts are added later, the app will need internal-transfer rules so those movements are not duplicated as income or expense.

## Range selector

The frontend uses presets to build a `startDate` and `endDate` pair:

- `THIS_MONTH`
- `PREVIOUS_MONTH`
- `LAST_3_MONTHS`
- `LAST_6_MONTHS`
- `THIS_YEAR`
- `PREVIOUS_YEAR`
- `CUSTOM`

For custom ranges, the user selects both dates manually.

## Backend endpoints

- `GET /api/dashboard/summary?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD`
- `GET /api/dashboard/category-breakdown-range?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD`
- `GET /api/dashboard/monthly-evolution?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD`
- `GET /api/dashboard/top-expenses?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&limit=10`
- `GET /api/dashboard/uncategorized?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD`
- `GET /api/dashboard/cash-flow-by-account?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD`
- `GET /api/dashboard/account-balances?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD`

## Calculations

- `income = sum(type === INCOME)`
- `expenses = sum(type === EXPENSE)`
- `savings = income - expenses`
- `savingRate = savings / income` if `income > 0`, otherwise `0`
- `transferAmount = sum(type === TRANSFER)`
- `investmentAmount = sum(type === INVESTMENT)`
- `investmentBuyAmount` sums investment outflows
- `investmentSellAmount` sums investment inflows
- `investmentNetAmount = investmentSellAmount - investmentBuyAmount`
- `estimatedTotalBalance = sum(estimatedBalance by account)`
- `averageDailyExpense` uses the number of days in the selected range
- `averageMonthlyExpense` uses the number of months in the selected range

## Review sections

- `Gasto por categoría` includes only `EXPENSE`.
- `Top gastos` includes only `EXPENSE`.
- `Movimientos por revisar` groups `Otros` and `categoryId = null`.
- `Flujo por cuenta` shows income, expenses, transfers and investments separately.
- `Saldos estimados por cuenta` shows the approximate balance per account at the selected end date.
- Investment movements are shown in separate cards and do not affect expense breakdowns or savings.

## Estimated balances

The account balance endpoint starts from each account `initialBalance` and accumulates movements up to the selected `endDate`.

- `INCOME` adds money.
- `EXPENSE` subtracts money.
- `TRANSFER` adds or subtracts depending on the description.
- `INVESTMENT` adds or subtracts depending on whether the row looks like a sell or a buy.

This is only an estimate. It is useful for dashboard context, but it is not a live bank reconciliation.

## Historical recategorization

The app can recategorize existing transactions with the current rules using:

- `POST /api/transactions/recategorize`

This updates `type` and `categoryId` when the rule is clear, without changing `amount` or `description`.
