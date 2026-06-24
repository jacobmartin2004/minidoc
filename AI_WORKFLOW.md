# AI Workflow

## Approach

The build followed the assignment sequence closely:

1. Scaffold the monorepo with `client` and `server`
2. Model the schema for `User`, `Document`, and `DocumentShare`
3. Implement the Express API and access control rules
4. Build the React dashboard and integrate Tiptap
5. Add upload and sharing flows
6. Add an automated API test
7. Write setup and architecture documentation

## Decisions

### Simple auth

I used a localStorage-backed user switcher instead of sessions or tokens because the assignment explicitly called for simple authentication.

### Rich text storage

I stored Tiptap JSON as a serialized string in SQLite so formatting can round-trip without inventing a custom HTML parser.

### Sharing model

I used a join table for sharing to keep the permission model explicit and easy to extend later.

### Migration runner

Prisma client generation worked as expected, but the Prisma migration engine was unreliable in the provided Node 26 environment. To keep the MVP runnable, I checked in SQL migration files and added a small migration runner at `server/prisma/setup.ts`. This keeps the schema versioned and setup deterministic without blocking the assignment on local engine compatibility.

## Validation Steps

- Ran `npm run db:migrate`
- Ran `npm run db:seed`
- Ran `npm test`
- Ran `npm run build -w server`
- Ran `npm run build -w client`

## Tradeoffs

- Upload import treats `.md` as plain text paragraphs rather than full Markdown-to-rich-text conversion.
- Auto-save is debounced client-side and does not include presence or conflict resolution.
- Shared editing is collaborative in the persistence model, not real-time.
