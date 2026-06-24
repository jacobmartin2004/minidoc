# Architecture

## Overview

MiniDoc is a small monorepo with a React frontend and an Express backend. The frontend owns presentation and local UX state. The backend owns persistence, validation, permissions, and document-sharing rules.

## Frontend

- `App.tsx` manages the dashboard, user switching, document selection, auto-save, upload, and sharing.
- `api.ts` centralizes HTTP requests and error handling.
- `RichTextEditor.tsx` wraps Tiptap and exposes a controlled editing surface.
- `constants.ts` stores the localStorage key for the active user.

### Frontend Data Flow

1. Load users from `GET /users`
2. Restore the selected user from localStorage
3. Load `myDocuments` and `sharedDocuments` from `GET /documents`
4. Update title and editor content locally
5. Auto-save via `PUT /documents/:id` after a short debounce

## Backend

- `app.ts` defines all routes and wires middleware.
- `auth.ts` resolves the current user from the `x-user-id` request header.
- `documents.ts` contains document access and ownership checks.
- `validation.ts` uses Zod for request validation.
- `serialize.ts` converts stored content strings back to JSON payloads for the client.
- `content.ts` handles editor content defaults and plain-text import conversion.

### Permissions Model

- Owners can read, update, delete, and share their own documents.
- Shared users can read and update shared documents.
- Only owners can delete or create share links.

## Database

### Tables

- `User`
- `Document`
- `DocumentShare`

### Relationships

- One `User` owns many `Document` rows
- One `Document` can be shared with many `User` rows through `DocumentShare`

## Storage Format

- Document content is stored as a serialized Tiptap JSON string in SQLite.
- Imported `.txt` and `.md` files are converted into paragraph-based Tiptap JSON.

## Prisma + SQLite Strategy

- `schema.prisma` remains the source of truth for the Prisma data model.
- Checked-in SQL lives in `server/prisma/migrations`.
- `server/prisma/setup.ts` applies migrations deterministically and keeps local setup simple.
- `prisma generate` produces the typed Prisma client used by the API and tests.

## Testing

- `server/tests/document-create.test.ts` verifies `POST /documents` with Supertest against the Express app instance.
- The test setup applies migrations, generates the Prisma client, and reuses the same local SQLite database file.
