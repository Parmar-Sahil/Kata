# Development prompts, phase by phase

These are my prompts rewritten in order, one per phase, so the flow is easy to follow next to the commit history. The exact wording I typed, with the assistant's replies, is in [chat-export.md](chat-export.md).

## 1. Plan and set up

> Plan the Event Ticket Booking kata in phases. Use TDD for every step: commit the failing test, then the code that makes it pass, then a refactor if needed. Use Conventional Commit messages and push after each phase. Start in my empty repo with Node, TypeScript and Express, and use MongoDB with Mongoose. Keep the Atlas connection string in a git-ignored `.env`.

Commits: `39c026d`, `a3ca3e6`, `6cc4dfa`, `e208daf`

## 2. Backend first: auth APIs

> Let's do the backend first. Add register and login with bcrypt-hashed passwords and a JWT, reject duplicate emails, and never let a client choose its own role. Then add middleware for logged-in users and admins, plus `GET /api/auth/me`. Test every endpoint with Supertest against a real MongoDB.

Commits: `2e5c604` to `332c799`

## 3. Events APIs

> Now the events APIs. Admins can create, update and delete events with validated input and unique event codes. Everyone logged in can list upcoming events and search by name, venue, category, date range and price range.

Commits: `f20fbed` to `dacc991`

## 4. Booking APIs

> Now bookings. Keep the booking rules as pure functions. Booking must never oversell, so prove it with parallel requests in a test. Admins can add seats. Users can list their bookings and cancel before the event starts, which gives the seats back. Don't allow deleting an event that still has confirmed bookings.

Commits: `84e8679` to `77f2fb8`

## 5. Errors and demo data

> Make every error the same JSON shape, including unknown routes, bad JSON and large bodies. Add a seed script with a demo admin, a demo user and sample events.

Commits: `cb99fe3` to `d635d81`

## 6. Now the frontend

> Now the frontend with React, Vite and Tailwind, still test first with React Testing Library. Build a typed API client, login and register pages with route guards, a dashboard with search and a booking dialog, a My bookings page with cancel, an admin page to manage events, and a navbar.

Commits: `4fcc7e5` to `4f0b4c0`

## 7. CI and docs

> Add GitHub Actions that run the backend and frontend tests and builds on every push. Then write the README, the test report and screenshots.

Commits: `f3bdc5e`, `86df32e`, `f94965b`, `37c07fa`

## 8. Deploy carefully

> Deploy the API and the frontend on my Vercel account. Go carefully: check things locally against Atlas before deploying, and keep secrets in Vercel's environment settings.

Commits: `893c256`, `70ba120`, `00cefa9`, `412f96c`

## 9. Improve the UI and UX

> Make the UI more modern and animated with a good library, but keep it calm and accessible: dialogs, toasts, category chips, loading skeletons, booking tabs and nicer cards.

Commits: `881dffc` to `086547b`

## 10. Now testing: audit everything

> Now test the whole site. Click every button, try bad inputs, and check validation and security on both the UI and the API. Fix each problem test first.

Commits: `4de36f2` to `39bdc16`

## 11. Wrap up

> Export the chat into `prompts/` and finish the "My AI Usage" section of the README.

Commits: `e76cb80` and the commit that added this file
