# Architecture

Money App is a personal finance application for a single user. It is intentionally not multi-user, not SaaS, and does not include login, roles, or multi-tenant logic in this first phase.

The stack is:

- Frontend: Angular with standalone components
- Backend: NestJS on Node.js
- ORM: Prisma
- Database: SQLite
- Language: TypeScript

The application is structured to stay simple now while leaving room for growth later. The first version focuses on manual CRUD, local storage, and a basic monthly dashboard. Future phases can extend the same domain model toward CSV imports, Trade Republic ingestion, Open Banking, broker APIs, an educational AI assistant, and investment portfolio tracking.

The backend exposes a REST API under `/api` and the frontend consumes it from `http://localhost:4200`. CORS is enabled in NestJS for local development.

Current backend domains:

- `accounts`
- `categories`
- `transactions`
- `budgets`
- `dashboard`
- `imports`

The `imports` module handles CSV preview and confirmation, stores an `ImportBatch` record, and attaches imported transactions to the batch through `importBatchId` and `rowHash` so repeated uploads can be detected locally.
