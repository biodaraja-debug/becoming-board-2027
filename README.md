# The 2027 Becoming Board

My private life tracker for 2027, at https://becoming-board-2027.vercel.app. Only I can log in.

- **Vercel** runs the website. **Supabase** keeps my entries and login. **GitHub** keeps the site's code (none of my entries). **Resend** sends the emails. All on free plans.

## Finish setting up (once)

Do these in order, on a computer.

**1. Close the door to new accounts**
1. Open https://supabase.com/dashboard/project/tbhaumaqnplyzqpojezf/auth/providers
2. Switch off **Allow new users to sign up**, then **Save**.

**2. Update the database**
1. In this GitHub repository, open `supabase/setup-2.sql` and press the **Copy raw file** button.
2. Open https://supabase.com/dashboard/project/tbhaumaqnplyzqpojezf/sql/new, paste, and press **Run**.
3. If Supabase warns about running it, confirm. It should answer **Reminders are ready**. It only adds things.

**3. Get an email key**
1. Sign up at https://resend.com **with the same email address I use to log in to the board**. Without a domain of my own, Resend only writes to that address.
2. Open **API Keys**, press **Create API Key**, choose **Sending access**, and copy the key. Never paste it in a chat or a file.

**4. Give the key to the website**
1. In Vercel, open the project **becoming-board-2027**, then **Settings**, then **Environment Variables**.
2. Name: `RESEND_API_KEY`. Value: the key. Save it for **Production**.
3. Open **Deployments**, press the three dots on the newest one, and choose **Redeploy**.
4. On the board, open **Settings** and press **Send me a test email**.

**5. Put a code in the login email** (an iPhone home-screen app needs it)
Stay logged in on the computer while doing this.
1. Open https://supabase.com/dashboard/project/tbhaumaqnplyzqpojezf/auth/smtp and switch on custom SMTP.
2. Sender email `onboarding@resend.dev`, sender name `Becoming Board`, host `smtp.resend.com`, port `465`, username `resend`, password: the same key. Save.
3. Open https://supabase.com/dashboard/project/tbhaumaqnplyzqpojezf/auth/templates, choose **Magic link or OTP**, replace everything with the text in `supabase/templates/magic_link.html`, and save.
4. Test it: open the board in a private window and ask for a login email. If none arrives in a few minutes, switch custom SMTP off again. Login then works as before, with a link only.

**6. Put the board on the phone**
- iPhone: open it in Safari, tap **Share**, then **Add to Home Screen**.
- Android: open it in Chrome, tap the three dots, then **Add to home screen**.

## Every day

- Everything saves by itself and shows **Saved**. If saving fails, the board says so, keeps what I typed on that device and tries again.
- **Change goals:** Goals page. *Edit* is for small fixes. *Restrategise* rewrites or moves a goal and keeps the original wording.
- **Change habits, essentials, targets, timezone or reminder times:** Settings. Past days keep the essentials I had then.

## Back up my data

Settings, then **My data**. Once a month is a good habit.
- **Spreadsheets (CSV):** a zip with one spreadsheet for each part of the board, for reading in Excel or Google Sheets.
- **Full backup (JSON):** one complete file, best for restoring everything.

The files hold my finances and journal, so keep them somewhere private. The free Supabase plan does not keep downloadable backups, so this copy is the safety net. There is no restore button: give the JSON file to a developer or Claude if it is ever needed.

## Update the site

Ask Claude for the change, or edit the code. Anything pushed to the `main` branch goes live by itself in about a minute. Updating never adds, changes or removes my entries: starting goals and habits were added once, when my account was created.

To undo a bad update: Vercel, **Deployments**, three dots on an older one, **Promote to Production** (or **Instant Rollback**).

## If something goes wrong

- **No login email:** wait a minute and look in spam. Supabase limits how many it sends in an hour.
- **The board won't open at all:** a free Supabase project can pause after about a week without use. Open the Supabase dashboard and press **Restore**.
- **No reminders:** press **Send me a test email** in Settings. It says what is wrong.

## Privacy

- Every table is locked so each row can only be read or changed by its owner. The database enforces this itself.
- A second account is refused by the database, even if sign-ups are left on by mistake.
- The only secret is the Resend key. It lives in Vercel and Supabase settings, never in this code or in the browser. The two Supabase values in `src/lib/supabase/env.ts` are public by design.
- No analytics, no trackers, and search engines are told to stay away. Reminder emails hold no private details.

## How reminders work

Every 15 minutes Supabase checks what is due, by the clock in my timezone. If something is, it asks the site to send it, using a password that only the database knows. Each reminder is written in a log before it is sent, so it can never go out twice. If sending fails it tries again for up to an hour.

Reminders run from 1 January to 31 December 2027. The monthly one starts on 1 February and the quarterly one on 1 April, because each looks back. The last look-backs arrive on 1 and 2 January 2028.

---

## For whoever works on the code

- `src/app` pages · `src/components` screens · `src/lib` every calculation (`calc`, `money`, `goals`, `reviews`, `dashboard`) · `src/lib/theme.ts` names and colours
- `supabase/migrations` tables and rules. `scripts/make-setup-sql.sh` joins them into the two files to paste. A new project needs `setup.sql`, then `setup-2.sql`.

**Run it on a computer** (needs Node 22 and Docker)
1. `npm install`
2. `bash scripts/practice-stack.sh`, then `node scripts/practice-gateway.mjs` in a second window: a throwaway practice database
3. Copy `.env.example` to `.env.local`. Without it, you would be using the real board.
4. `npm run dev`, then open http://localhost:3000

**Check it:** `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, and with the practice database running, `npm run test:security`.
For the browser tests, start the site with `RESEND_API_KEY=practice RESEND_URL=http://localhost:54399 npm start`. Then run each of `today`, `lists`, `goals`, `reviews` and `settings` as `node tests/browser/today.mjs <folder>`, each on a fresh practice database that has only an `owner@example.com` account.
