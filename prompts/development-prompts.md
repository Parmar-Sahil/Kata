# Development prompts

My prompts to Aside during the build, cleaned up and grouped by phase. Each phase lists the commits it produced, so the prompts can be read alongside the history.

## 1. Plan and set up

> Plan the Event Ticket Booking kata in phases and use TDD throughout: commit a failing test, then the smallest code that makes it pass, then refactor when it helps. Use Conventional Commit messages and push after every phase.
>
> Stack: Node, TypeScript and Express for the API, MongoDB Atlas with Mongoose for data. Keep the connection string in a git-ignored `.env`. Bookings will need transactions, so run the tests against an in-memory MongoDB replica set. Start with a health check endpoint.

Commits: `39c026d`, `a3ca3e6`, `6cc4dfa`, `e208daf`

## 2. Backend first: authentication

> Let's build the backend first, starting with auth. Register users with bcrypt-hashed passwords and reject duplicate emails case-insensitively. Validate input with zod and strip unknown fields, so nobody can register themselves as an admin. Login returns a JWT and must not reveal whether the email or the password was wrong. Then add `authenticate` and `requireAdmin` middleware and `GET /api/auth/me`. Test every endpoint over HTTP with Supertest.

Commits: `2e5c604` to `332c799`

## 3. Events APIs

> Now the events APIs. Admins can create, update and delete events; other users get 401 or 403. Validate every field, keep event codes unique, and store prices in paise to avoid rounding errors. Any logged-in user can list upcoming events, soonest first, and search by name, venue, category, date range and price range, with the filters combinable.

Commits: `f20fbed` to `dacc991`

## 4. Booking APIs

> Now bookings. Keep the booking and cancellation rules as pure functions that take the current time, so they are easy to unit test. Booking must never oversell: do it as one conditional update inside a transaction, and prove it with a test that fires 8 parallel requests at an event with 3 seats. Admins can add seats. Users can list their own bookings and cancel before the event starts, which returns the seats. Refuse to delete an event that still has confirmed bookings.

Commits: `84e8679` to `77f2fb8`

## 5. Consistent errors and demo data

> Give every error the same JSON shape, including unknown routes, invalid JSON, oversized bodies and unexpected crashes, without leaking internals. Add an idempotent seed script with a demo admin, a demo user and sample events.

Commits: `cb99fe3` to `d635d81`

## 6. Frontend

> Now the frontend: React, Vite, TypeScript and Tailwind, still test first with Vitest and React Testing Library. Build a typed API client that handles tokens and logs out on 401, login and register pages with route guards, a dashboard with event cards, search filters and a booking dialog, a My bookings page with confirm-to-cancel, an admin page to create, edit and delete events and add seats, and a navbar that only shows admin links to admins.

Commits: `4fcc7e5` to `4f0b4c0`

## 7. CI and documentation

> Add a GitHub Actions workflow that runs the backend and frontend tests and builds on every push. Then write the README (setup, API reference, design decisions), a test report with coverage, and screenshots of every screen.

Commits: `f3bdc5e`, `86df32e`, `f94965b`, `37c07fa`

## 8. Deploy

> Deploy the API as a Vercel serverless function and the frontend as a static site on my Vercel account. Test the function entry locally against Atlas before deploying, keep secrets in Vercel's environment settings, and add the live links to the README.

Commits: `893c256`, `70ba120`, `00cefa9`, `412f96c`

## 9. UI and UX polish

> Make the UI feel modern with subtle animation using Motion: spring dialogs, sliding toasts, an animated nav pill, one-tap category chips, skeleton loaders, booking tabs and ticket-style booking cards. Respect reduced-motion settings and keep everything accessible. New behaviour still goes red, then green.

Commits: `881dffc` to `086547b`

## 10. Testing and security audit

> Now test the whole app like a user and an attacker. Click every button, try bad and extreme inputs, and probe the API for validation, auth and concurrency problems. Fix each issue test first. Cover at least: clear validation messages, a cap on tickets per booking, a cap on total seats, strict date formats, password length versus bcrypt's 72-byte limit, pinned JWT algorithms, rate limiting on login, sign-up and booking, edits that can't overwrite seats booked meanwhile, focus handling in dialogs, inline errors for impossible search ranges, and keyboard support for tabs.

Commits: `4de36f2` to `39bdc16`

## 11. Final review fixes

> While testing the live site I found a few rough edges. Fix each one test first:
>
> - The ticket box lets me type a number above the limit before it complains. Cap it while I type and say why (at most 10 per booking, never more than the seats left).
> - Search lets me pick dates in the past, but only upcoming events are listed. Stop past dates in the pickers and explain it if an old date still gets in.
> - The native dropdowns and date boxes look out of place. Replace them with a styled dropdown (category icons, keyboard support) and a calendar picker with Today and Clear, in the search bar and in the admin event form (date plus a 30-minute time list). They must not get clipped inside dialogs.
> - Searching should not need the button. Run the search automatically about 400 ms after I stop typing, apply pickers straight away, and make sure a slow older response can't overwrite newer results.

Commits: `b95d554` to `a70f775`

## 12. Wrap up

> Update the README, test report and screenshots with the final state, and document how I used AI.

Commits: `2e866bc`, `39bdc16`, `0ce95c6`, `0801266` and the final `docs` commits
