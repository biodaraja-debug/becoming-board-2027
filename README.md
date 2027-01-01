# The 2027 Becoming Board

A private life tracker for one person. This README grows with each stage; the full plain-English guide comes in Stage 5.

## Where things are

- `src/app` – the pages
- `src/lib/calc.ts` – every calculation
- `src/lib/theme.ts` – page names and colours
- `supabase/migrations` – the database tables, privacy rules and one-time starting content
- `supabase/templates/magic_link.html` – the login email
- `scripts/`, `tests/` – a practice database and the tests

## Privacy

- Every table only shows a row to its owner. This is enforced by the database itself.
- The database refuses a second account, even if sign-ups are left on by mistake.
- Starting goals and habits are added once, when the owner's account is created. Updating the site never adds or overwrites anything.

## Run it on a computer

Needs Node 22, Docker and this folder.

1. `npm install`
2. `bash scripts/practice-stack.sh` then `node scripts/practice-gateway.mjs` (a throwaway practice database)
3. Copy `.env.example` to `.env.local` (without it, you would be using your real board)
4. `npm run dev` and open http://localhost:3000

## Check it

`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.
With the practice database running: `npm run test:security`. With `npm start` running too, and an account for
`owner@example.com`: `node tests/browser/today.mjs <folder>`, then `node tests/browser/lists.mjs <folder>` for Money and Career, and `goals.mjs` for Goals and Quarters (each needs a fresh practice database).
