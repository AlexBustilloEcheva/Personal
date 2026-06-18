# CSV Imports

This phase adds local CSV ingestion for a single-user finance app. It is intentionally simple and does not include Open Banking, a live Trade Republic integration, login, or multi-user behavior.

## Supported sources

- `GENERIC_CSV`
- `TRADE_REPUBLIC_CSV`

## Generic CSV format

Expected columns:

- `date`
- `description`
- `amount`

Example:

```csv
date,description,amount
2026-05-01,Mercadona,-43.20
2026-05-02,Nomina,1800
```

## Sign rules

- If `amount < 0`, the transaction becomes `EXPENSE`.
- If `amount > 0`, the transaction becomes `INCOME`.
- If `amount = 0`, the row is invalid.

The stored `amount` is normalized to a positive number. The `type` field keeps the semantic meaning.

## Duplicate detection

Imported rows compute a `rowHash` from:

- normalized date
- description
- original amount text
- `accountId`
- import `source`

The transaction table stores `rowHash` and `importBatchId`. The backend uses the `accountId + rowHash` unique constraint to avoid importing the same row twice for the same account.

## Category suggestions

The preview step suggests a category using rules with priority. More specific matches run before generic ones.

Normalization rules:

- lowercases the description
- removes accents
- replaces symbols with spaces
- collapses repeated spaces
- also builds a compact version without spaces for strings like `PMNTSBVEATS`

Current keyword groups:

- `Restaurantes`: `uber eats`, `ubereats`, `pmntsbveats`, `eats pending`, `glovo`, `just eat`, `kebab`, `gastrobar`, `casa de comidas`, `restaurante`, `ristorante`, `gelateria`, `bar plaza`, `bakery`, `pintxolari`, `smash and go`, `tango venezia`, `cocomad bakery`, `burger`, `mcdonald`, `kfc`
- `Transporte`: `cabify`, `uberpayment`, `uber trip help uber com`, `uber trip`, `ubr pending uber com`, `pending uber com`, `pending.uber.com`, `uber pending`, `ubr pending`, `blablacar`, `renfe cercanias`, `renfe`, `metro`, `taxi`, `avm`, `ve.la`, `ve la`, `vela spa`, `venice transport`
- `Suscripciones`: `openai`, `chatgpt`, `netflix`, `spotify`, `hbo`, `disney`, `prime video`, `amazon prime`
- `Supermercado`: `mercadona`, `carrefour`, `lidl`, `aldi`, `dia supermercado`, `mp dia`, `dia`, `alimentacion`, `consum`
- `Salud`: `farmacia`, `hospital`, `clinica`
- `Ocio`: `instant gaming`, `blizzard`, `steam`, `playstation`, `xbox`, `cine`, `eventize`, `entradas`, `cheecks`
- `Nómina`: `nomina`, `salario`, `payroll`
- `Inversión`: `trade republic`, `bitcoin`, `silver miners`, `oil gas`, `oil & gas`, `global x`, `ucits`, `etf`, `usd acc`, `dividend`, `dividendo`, `interest`, `interes`
- fallback: `Otros`

If a suggested category does not exist in the database, confirm keeps `categoryId` as `null` instead of failing.

To add a new keyword, edit `backend/src/imports/categorization/category-rules.ts` and add it to the right category group.

## Trade Republic CSV

The parser currently supports the real Trade Republic header:

```csv
datetime,date,account_type,category,type,asset_class,name,symbol,shares,price,amount,fee,tax,currency,original_amount,original_currency,fx_rate,description,transaction_id,counterparty_name,counterparty_iban,payment_reference,mcc_code
```

### Description fallback order

The normalized description uses this priority:

- `name` if it has a value
- `description` if `name` is empty
- a constructed fallback using `type`, `category`, `asset_class`, `symbol`, `counterparty_name`, and `payment_reference`

The row is only marked invalid if there is no useful text at all.

### Type mapping

- `INTEREST_PAYMENT` -> `INCOME`
- `CUSTOMER_INPAYMENT` -> `INCOME`
- `TRANSFER_INSTANT_INBOUND` -> `INCOME`
- `TRANSFER_INSTANT_OUTBOUND` -> `EXPENSE`
- `BUY` -> `INVESTMENT`
- `SELL` -> `INVESTMENT`
- `CARD_TRANSACTION` -> `EXPENSE`

For this POC, incoming cash movements from Trade Republic are treated as visible income because the app only has one imported account. When more accounts are added later, internal-transfer rules will be needed to avoid duplicating income and expense.

### Investment handling

Rows are treated as `INVESTMENT` when they match any of these signals:

- `category = TRADING`
- `type = BUY`
- `type = SELL`
- `asset_class` is `FUND`, `STOCK`, `CRYPTO`, or `ETF`
- `name` mentions things like `Bitcoin`, `Silver Miners`, `Oil & Gas`, `ETF`, or `USD (Acc)`

For these rows, the category guess is `Inversión`.

### Transfer and top up handling

Rows are treated as `INCOME` when they match:

- `Incoming transfer`
- `Google Pay Top up`
- `Top up`

Rows are treated as `EXPENSE` when they match:

- `Outgoing transfer`
- `TRANSFER_INSTANT_OUTBOUND`

### Card transaction handling

For `CARD_TRANSACTION` rows:

- the internal type is `EXPENSE`
- the amount is stored as a positive absolute value
- category suggestion first uses text rules
- if text is unclear, MCC fallback is used

MCC fallback examples:

- `5812`, `5813`, `5814` -> `Restaurantes`
- `4111`, `4112`, `4121`, `4131`, `4789` -> `Transporte`
- `5411`, `5499` -> `Supermercado`
- `5912`, `8062`, `8011` -> `Salud`

### Current limitations

- The parser is local and file-based only.
- Trade Republic exports may still need small adjustments if the provider changes column names.
- There is no automatic account reconciliation.
- There is no AI-based categorization beyond the keyword heuristic.
- Duplicate detection only prevents repeated imports for the same account and row hash.
- Estimated balances are approximate because transfers and investments are inferred from descriptions, not from a live bank feed.
