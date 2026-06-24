# Submission Notes

## What’s Included

- React + TypeScript + Vite frontend
- Express + TypeScript backend
- SQLite persistence
- Prisma schema
- Checked-in migration SQL
- Prisma seed script
- Automated API test for document creation
- README, architecture notes, and workflow notes

## Core Assignment Coverage

- Simple authentication with two seeded demo users
- Document CRUD
- Tiptap rich text editor with bold, italic, underline, headings, bullet lists, and numbered lists
- Auto-save
- `.txt` and `.md` upload
- Sharing with read/write access
- Separate `My Documents` and `Shared With Me` views
- API validation and error handling

## Commands Used for Verification

```bash
npm run db:migrate
npm run db:seed
npm test
npm run build
```

## Practical Tradeoffs

- The editor supports collaborative access through shared persistence, but not live multi-cursor real-time syncing.
- Markdown uploads are imported as text content to keep the MVP reliable and focused.
- The migration flow uses checked-in SQL plus Prisma client generation for runtime stability in this environment.
