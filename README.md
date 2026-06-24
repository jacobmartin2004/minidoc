# MiniDoc

MiniDoc is a production-oriented MVP for collaborative document editing inspired by Google Docs. It includes seeded demo users, rich text editing with Tiptap, auto-save, file import, sharing, and SQLite persistence.

## Tech Stack

- Frontend: React + TypeScript + Vite
- Backend: Node.js + Express + TypeScript
- Database: SQLite
- ORM: Prisma
- Styling: Tailwind CSS
- Editor: Tiptap
- Testing: Vitest + Supertest

## Features

- Switch between seeded demo accounts with localStorage persistence
- Create, rename, edit, delete, and auto-save documents
- Import `.txt` and `.md` files into new documents
- Share documents with another user for read/write access
- Separate dashboard views for `My Documents` and `Shared With Me`
- API validation and user-friendly error handling

## Demo Users

- `jacob@test.com`
- `john@test.com`

## Project Structure

```text
minidoc/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── api.ts
│   │   ├── App.tsx
│   │   ├── constants.ts
│   │   ├── index.css
│   │   ├── main.tsx
│   │   └── types.ts
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
├── server/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   ├── seed.ts
│   │   └── setup.ts
│   ├── src/
│   │   ├── app.ts
│   │   ├── auth.ts
│   │   ├── content.ts
│   │   ├── database-url.ts
│   │   ├── documents.ts
│   │   ├── http.ts
│   │   ├── index.ts
│   │   ├── prisma.ts
│   │   ├── serialize.ts
│   │   └── validation.ts
│   ├── tests/
│   ├── .env.example
│   ├── package.json
│   ├── prisma.config.ts
│   ├── tsconfig.json
│   └── vitest.config.ts
├── AI_WORKFLOW.md
├── ARCHITECTURE.md
├── README.md
└── SUBMISSION.md
```

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create local env files:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

3. Create the SQLite schema and generate the Prisma client:

```bash
npm run db:migrate
```

4. Seed the demo users:

```bash
npm run db:seed
```

5. Start both apps:

```bash
npm run dev
```

Frontend: `http://localhost:5173`

Backend: `http://localhost:4000`

## Scripts

- `npm run dev` starts frontend and backend together
- `npm run build` builds both packages
- `npm test` runs the automated API test
- `npm run db:migrate` applies checked-in SQL migrations and generates the Prisma client
- `npm run db:seed` seeds the demo users

## Environment Variables

### `server/.env`

```bash
DATABASE_URL="file:./prisma/dev.db"
PORT=4000
CLIENT_URL="http://localhost:5173"
```

### `client/.env`

```bash
VITE_API_URL="http://localhost:4000"
```

## API

### Users

- `GET /users`

### Documents

- `GET /documents`
- `GET /documents/:id`
- `POST /documents`
- `PUT /documents/:id`
- `DELETE /documents/:id`

### Sharing

- `POST /documents/:id/share`

### Uploads

- `POST /upload`

## Notes

- Authentication is intentionally simple: the frontend sends the selected user through the `x-user-id` header.
- Rich text content is stored as serialized Tiptap JSON to preserve formatting.
- The Prisma client is generated normally. The migration step uses checked-in SQL migrations through `server/prisma/setup.ts` because that was the most reliable option under the provided Node 26 environment.
