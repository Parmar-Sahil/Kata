# Showtime: Event Ticket Booking System

[![CI](https://github.com/Parmar-Sahil/Kata/actions/workflows/ci.yml/badge.svg)](https://github.com/Parmar-Sahil/Kata/actions/workflows/ci.yml)

A full-stack event ticket booking app built test-first (TDD) for the Incubyte Software Craftsperson kata. Users browse and search upcoming events, book tickets and cancel bookings. Admins create, edit and delete events and add seats.

**Live demo:** https://showtime-kata.vercel.app (API: https://showtime-kata-api.vercel.app/api/health)

**Demo accounts** (demo-only passwords, created by the seed script):

| Role | Email | Password |
|---|---|---|
| Admin | admin@demo.com | Admin@12345 |
| User | user@demo.com | User@12345 |

---

## Features

- Register, log in and stay logged in (JWT). Every event page needs a login.
- Dashboard of upcoming events, soonest first, with clear "Only 5 left" and "Sold out" states.
- One-tap category chips, plus search by name, venue, category, date range and price range. Results update by themselves 400 ms after you stop typing (pickers apply at once), with a calendar date picker that only offers today or later, since only upcoming events are listed.
- Book 1 to 10 tickets per booking. Seats never oversell, even when many users book at the same moment.
- My bookings: ticket-style cards, newest first, with All / Upcoming / Past / Cancelled tabs. Cancelling gives the seats back.
- Admin: create, edit (partial update) and delete events, and add seats. Events with confirmed bookings can't be deleted.
- Responsive UI: top navbar on desktop, bottom tab bar on phones.
- Keyboard and screen-reader friendly: dialogs keep focus inside and hand it back on close, booking tabs follow the arrow-key tabs pattern, and form errors are linked to their fields.
- Forms explain problems inline before calling the API (price and date ranges, text lengths, ticket and seat limits).
- Animated, but calm: spring dialogs, sliding toasts, a gliding nav pill, staggered cards and skeleton loaders. Motion is turned down automatically when the OS asks for reduced motion.

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| API | Node.js, TypeScript, Express 5 | Small, explicit, easy to test with Supertest |
| Database | MongoDB Atlas + Mongoose 9 | Document model fits events and bookings; transactions for seat updates |
| Validation | Zod | One schema gives parsing, types and readable error messages |
| Auth | JWT + bcrypt | Stateless API, hashed passwords |
| Frontend | React 19, Vite 8, Tailwind CSS v4, React Router | Fast dev loop, small bundle |
| Motion | Motion (successor of Framer Motion) | Spring animations, shared layout transitions, respects reduced-motion |
| Tests | Vitest, Supertest, mongodb-memory-server, React Testing Library | Real MongoDB in tests, user-level UI tests |
| CI | GitHub Actions | Typecheck, tests with coverage and build on every push |

## Architecture

```
HTTP request
  -> route (auth + admin guard + Zod validation)
    -> controller (HTTP only: status codes, JSON)
      -> service (use cases, DB access, transactions)
        -> rules (pure functions: no DB, no Express, "now" passed in)
```

Services throw domain errors (`AppError` with a status and a code). One error handler turns them into JSON, so services never know about Express.

```
backend/
  src/
    app.ts                 Express app (no listen, so tests can use it directly)
    server.ts              Connects to MongoDB and starts listening
    config/env.ts          Validated environment variables (fails fast)
    middleware/            authenticate, requireAdmin, validate, errorHandler
    modules/
      auth/                register, login, me, JWT helpers
      events/              list, search, create, update, delete, add seats
      bookings/            book, my bookings, cancel, pure booking rules
      users/               user model
    shared/                errors, money (paise <-> rupees), Mongo helpers
    scripts/seed.ts        Demo users and events (safe to run again)
  tests/
    unit/                  Pure rule tests
    integration/           HTTP tests against a real in-memory MongoDB replica set
frontend/
  src/
    api/                   fetch wrapper, typed endpoints
    context/               Auth and toast state
    components/            Event card, dialogs, navbar, route guards
    pages/                 Login, Register, Dashboard, My bookings, Admin
    utils/                 Formatting, event status, validation
```

## API reference

Base URL: `/api`. All endpoints except register, login and health need `Authorization: Bearer <token>`.

| Method | Path | Who | Success | Notes |
|---|---|---|---|---|
| GET | `/health` | anyone | 200 | `{ "status": "ok" }` |
| POST | `/auth/register` | anyone | 201 | `{ name, email, password }`. Always creates a USER |
| POST | `/auth/login` | anyone | 200 | `{ email, password }` -> `{ token, user }` |
| GET | `/auth/me` | user | 200 | Current user |
| GET | `/events` | user | 200 | Upcoming events, soonest first |
| GET | `/events/search` | user | 200 | Query: `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| POST | `/events` | admin | 201 | `{ code, name, venue, category, startsAt, ticketPrice, seatsAvailable }` |
| PUT | `/events/:id` | admin | 200 | Any subset of the fields above |
| DELETE | `/events/:id` | admin | 204 | 409 if the event has confirmed bookings |
| POST | `/events/:id/add-seats` | admin | 200 | `{ seats }` |
| POST | `/events/:id/book` | user | 201 | `{ tickets }` -> `{ booking }` |
| GET | `/bookings/me` | user | 200 | My bookings, newest first, with event details |
| POST | `/bookings/:id/cancel` | owner | 200 | Seats go back to the event |

Categories: `CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`. Prices are rupees with up to 2 decimals.

Example:

```http
POST /api/events/66f1.../book
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json

{ "tickets": 2 }
```

```json
{
  "booking": {
    "id": "66f2...",
    "tickets": 2,
    "unitPrice": 499,
    "totalPrice": 998,
    "status": "CONFIRMED",
    "event": { "id": "66f1...", "name": "Stand-up Comedy Night", "startsAt": "2026-12-15T14:30:00.000Z" }
  }
}
```

### Errors

Every error has the same shape:

```json
{ "error": { "code": "NOT_ENOUGH_SEATS", "message": "Only 3 seats left for this event", "details": null } }
```

| Status | Codes |
|---|---|
| 400 | `VALIDATION_ERROR` (message is the first field problem, `details` lists all of them), `INVALID_JSON`, `BAD_REQUEST` |
| 401 | `UNAUTHORIZED`, `INVALID_TOKEN`, `INVALID_CREDENTIALS` |
| 403 | `FORBIDDEN` (not admin), `NOT_BOOKING_OWNER` |
| 404 | `EVENT_NOT_FOUND`, `BOOKING_NOT_FOUND`, `ROUTE_NOT_FOUND` |
| 409 | `EMAIL_TAKEN`, `DUPLICATE_EVENT_CODE`, `SOLD_OUT`, `NOT_ENOUGH_SEATS`, `EVENT_ALREADY_STARTED`, `ALREADY_CANCELLED`, `EVENT_HAS_BOOKINGS`, `SEAT_LIMIT_REACHED` |
| 413 | `PAYLOAD_TOO_LARGE` |
| 415 | `UNSUPPORTED_MEDIA_TYPE` (unknown body encoding or charset) |
| 429 | `TOO_MANY_REQUESTS` (rate limit hit; `Retry-After` says when to try again) |
| 500 | `INTERNAL_ERROR` (details are logged, never sent to the client) |

## Business rules and how they are enforced

- **No overselling.** A booking is one conditional update: decrease `seatsAvailable` by `n` only if `seatsAvailable >= n` and the event hasn't started, inside a MongoDB transaction that also creates the booking. If the update matches nothing, the service works out why (sold out, not enough seats, started) and returns 409. A test fires 8 parallel requests at an event with 3 seats and checks that exactly 3 succeed and seats end at 0.
- **Price snapshot.** Each booking stores the unit price and total at booking time, so later price edits never change what someone paid.
- **Cancelling.** Only the owner can cancel (403 otherwise), only once (409), and only before the event starts (409). The status change and the seat refund happen in one transaction.
- **Deleting events.** Rejected with 409 while confirmed bookings exist, so booking history is never lost silently. The check and the delete run in one transaction, so a booking made at the same moment can't be orphaned.
- **Ticket cap.** At most 10 tickets per booking, so one buyer can't take a whole event in one request.
- **Seat cap.** An event holds at most 1,000,000 seats. Add seats is a conditional `$inc` that refuses (409 `SEAT_LIMIT_REACHED`) to go past it.
- **No lost seat updates.** The admin edit form sends only the fields that changed, and the API writes only the fields it receives, so editing a name can't overwrite seats that were booked while the form was open.
- **Pure rules.** `bookings.rules.ts` holds the booking and cancel decisions as pure functions that take `now` as an argument, so time-based rules are tested without fake timers.

## Assumptions and design decisions

1. **HTTP codes:** 400 bad input, 401 not logged in, 403 logged in but not allowed, 404 not found, 409 conflicts with current state.
2. **Register always creates a USER.** Unknown fields like `role` are stripped. Admins come only from the seed script.
3. **All event routes need a login**, as the brief lists them under "Events (Protected)".
4. **"Upcoming"** means `startsAt` is after now. Past events can't be created, booked or cancelled.
5. **Money** is stored as integer paise to avoid floating-point errors. The API speaks rupees with up to 2 decimals.
6. **Event codes** are unique, upper-cased, and limited to letters, numbers and dashes. An update may keep the event's own code.
7. **Roles are not trusted from the token.** `authenticate` reloads the user from the database on every request, so a deleted or demoted user loses access straight away.
8. **Login doesn't reveal whether an email exists:** unknown emails still run a bcrypt compare and get the same 401.
9. **JWT lives in localStorage** for simplicity. An httpOnly cookie with refresh tokens is listed under future improvements.
10. **Times** are stored in UTC and shown in the browser's local time zone. The API only accepts full ISO 8601 date-times (for example `2030-05-01T18:30:00Z`), so values like `"2030"` or a bare number are rejected.
11. **Rate limits** (express-rate-limit, in memory per instance): login 10 failed attempts per 15 minutes per IP and email (successful logins don't count), sign-up 20 per hour per IP, booking 30 per minute per IP. All are configurable with `RATE_LIMIT_*` env vars (0 turns one off) and are off in the test config. `TRUST_PROXY` (1 on Vercel) makes the limiter see the real client IP.
12. **Passwords** are 8 to 72 characters, because bcrypt ignores everything after 72 bytes. JWTs are signed and verified with HS256 only, and their subject must be a valid user id.
13. **Register reveals taken emails** (409 `EMAIL_TAKEN`). This is a deliberate trade-off for a clear sign-up form; the rate limit slows down anyone trying to list accounts.

## Local setup

**Prerequisites:** Node.js 20.19+ (22 recommended) and a MongoDB that supports transactions (a free Atlas cluster, or a local single-node replica set).

Local MongoDB with Docker (optional):

```bash
docker run -d --name mongo -p 27017:27017 mongo:8 --replSet rs0
docker exec mongo mongosh --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'localhost:27017'}]})"
```

Backend:

```bash
cd backend
cp .env.example .env     # set MONGODB_URI and JWT_SECRET
npm install
npm run seed             # demo users and events
npm run dev              # http://localhost:4000
```

For the Docker database use `MONGODB_URI=mongodb://127.0.0.1:27017/ticket-booking?replicaSet=rs0&directConnection=true`.

Frontend:

```bash
cd frontend
cp .env.example .env     # VITE_API_URL=http://localhost:4000/api
npm install
npm run dev              # http://localhost:5173
```

Tests (no database setup needed, the backend tests start their own MongoDB):

```bash
cd backend && npm test          # or npm run test:coverage
cd frontend && npm test         # or npm run test:coverage
```

## Deployment

Both apps run on Vercel, with MongoDB Atlas as the database.

- **API** (`backend/`): `vercel.json` compiles the TypeScript with `npm run build`, and `api/index.js` exposes the compiled Express app as one serverless function. Warm instances reuse a single MongoDB connection. Env vars: `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN` (the frontend URL), `NODE_ENV=production`.
- **Frontend** (`frontend/`): a static Vite build. `VITE_API_URL` points at the API, and `vercel.json` rewrites every path to `index.html` so deep links like `/bookings` survive a refresh.
- Serverless cold starts can make the first request after a quiet period take a second or two.

## Screenshots

| | |
|---|---|
| Login ![Login](docs/screenshots/01-login.jpg) | Dashboard ![Dashboard](docs/screenshots/02-dashboard.jpg) |
| Category filter ![Category filter](docs/screenshots/03-search.jpg) | Booking dialog ![Booking](docs/screenshots/04-book-dialog.jpg) |
| Cancel confirmation ![Cancel](docs/screenshots/05-cancel-confirm.jpg) | My bookings ![My bookings](docs/screenshots/06-my-bookings.jpg) |
| Admin events ![Admin](docs/screenshots/07-admin-events.jpg) | Edit event ![Edit](docs/screenshots/08-admin-edit.jpg) |
| Add seats ![Add seats](docs/screenshots/09-admin-add-seats.jpg) | Delete blocked by bookings ![Delete blocked](docs/screenshots/10-delete-blocked.jpg) |
| Mobile dashboard ![Mobile](docs/screenshots/11-mobile-dashboard.jpg) | Mobile bookings ![Mobile bookings](docs/screenshots/12-mobile-bookings.jpg) |

## Test report

| Suite | Tests | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|
| Backend | 137 passed (12 files) | 96.73% | 86.87% | 97.87% | 97.71% |
| Frontend | 100 passed (18 files) | 90.47% | 84.79% | 87.89% | 92.42% |

The booking rules module has 100% coverage. Full terminal output: [docs/test-report.md](docs/test-report.md).

## TDD approach

Each behaviour went through red, green, refactor, with a commit at each step:

1. `test(scope): ... (red)`: one failing test, run and seen failing.
2. `feat(scope): ...`: the smallest change that passes, with the whole suite green.
3. `refactor(scope): ...`: cleanup with tests still green, when needed.

The commit history shows this rhythm from the health check through auth, events, bookings and the frontend pages. Backend tests are mostly HTTP-level (Supertest against a real MongoDB replica set) so they test behaviour, not implementation. The booking rules also have fast unit tests.

## My AI Usage

**Tool:** Aside, an AI browser agent running Anthropic's Claude. I used it as a pair programmer for the whole kata, from planning to deploying.

**How I worked with it** ([prompts/development-prompts.md](prompts/development-prompts.md) lists my prompts phase by phase with their commits):
- **Plan first.** Before any code I asked for a complete plan covering TDD for each step and how to commit and push. That gave the phases, a test list per feature and the commit rules: a red commit, a green commit, a refactor when needed, Conventional Commit messages, and a push after each phase.
- **My stack choices.** I asked to use MongoDB with Mongoose and gave the Atlas connection through a git-ignored `.env`, never in a commit. Because bookings need transactions, the tests run against an in-memory MongoDB replica set.
- **Building.** The assistant wrote the tests and code in small steps; I steered each phase and checked it in the browser. The backend took 36 commits and the frontend 19, almost all in red/green pairs.
- **Deploying.** When I hit an error I asked it to slow down and work carefully. It checked the README against the commit history, tested the serverless entry locally against Atlas, and only then deployed to my own Vercel account.
- **Polish, then audit.** I asked for a modern, animated UI, then asked it to click every button and check all validation and security issues. That audit found real bugs, each fixed test first (16 commits).
- Every commit the AI helped write has a `Co-authored-by: Aside` trailer, so its share of the work is visible in the history.

**Things caught and changed during the build:**
- Overselling was treated as a test-first requirement: the red test for booking included 8 parallel requests for 3 seats before any booking code existed, which ruled out a simple read-then-write design.
- Event dates were first formatted by patching locale strings; this was refactored to build them from `Intl.DateTimeFormat` parts, which is safer across browsers.
- Mongoose 9 deprecated `new: true` on `findOneAndUpdate`; this was switched to `returnDocument: 'after'`.
- Registering with `"role": "ADMIN"` in the body had to be impossible; the schema strips unknown fields and a test covers it.
- The audit found that one buyer could take every seat in a single booking, that "add seats" could push an event past its limit, that the admin edit form re-sent `seatsAvailable` and could overwrite seats booked while it was open, and that login had no rate limit. All four now have tests and fixes.
- The first rate limiter also counted successful logins, which showed up in the live API's rate-limit headers after deploying; anyone signing in and out of the demo account ten times would have been locked out. Now only failed attempts count.

**Reflection:** AI made the boilerplate, test scaffolding and repetitive UI work much faster. What still needed my attention was deciding what to build and checking the result: the business rules, concurrency, security limits, and clicking through the real app instead of trusting green tests alone. The audit showed why: the 198 tests that were already passing had still missed several of these bugs.

My prompts, grouped by phase with their commits, are in [prompts/development-prompts.md](prompts/development-prompts.md).

## Future improvements

- httpOnly cookie sessions with refresh tokens
- Pagination for events and bookings
- A shared rate-limit store (Redis) so limits hold across serverless instances
- Email confirmations
- Seat maps and seat selection
- Idempotency keys so a retried booking request can't book twice
