# Zync - Backend

This is the Node.js API for the Zync version control platform.

## Tech Stack
- **Runtime**: Node.js (ESM)
- **Framework**: Express
- **Database**: PostgreSQL (pg pool)
- **Validation**: Zod
- **Auth**: JWT with Cookie-parser

## Development
```bash
npm install
npm run dev
```

## Folder Structure
- `src/controllers`: Request handlers and validation logic.
- `src/services`: Business logic and orchestration.
- `src/repositories`: Raw SQL queries and database access.
- `src/routes`: API endpoint definitions.
- `src/db`: Database connection pooling.

## Database
The schema is defined in `schema.sql` at the project root. It uses a DAG (Directed Acyclic Graph) structure to represent commit history.
