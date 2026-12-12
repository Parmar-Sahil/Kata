# Test report

Generated on 12 Dec 2026, 12:48 IST from `npm run test:coverage` in each package (Windows 11, Node 26). CI runs the same suites on Ubuntu with Node 22 on every push.

| Suite | Test files | Tests | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|---|
| Backend (Vitest + Supertest + in-memory MongoDB replica set) | 10 | 121 passed | 96.07% | 87.40% | 97.59% | 97.48% |
| Frontend (Vitest + React Testing Library + jsdom) | 14 | 74 passed | 87.60% | 80.60% | 82.32% | 89.59% |

Notes:
- The backend tests talk to a real `mongod` (started by `mongodb-memory-server` as a single-node replica set), so transactions and the atomic seat update run exactly as in production. Nothing is mocked below the HTTP layer.
- `src/modules/bookings/bookings.rules.ts` (the pure booking and cancellation rules) has 100% coverage.
- Excluded from backend coverage: `src/server.ts` (startup), `src/lib/db.ts` (connection wiring) and `src/scripts/seed.ts`. They are exercised by running the app.
- Excluded from frontend coverage: `src/main.tsx` and test helpers. `src/api/endpoints.ts` is low because page tests mock it on purpose; `client.ts` (the fetch wrapper) is tested directly.

## Backend output

```text
RUN  v5.1.2 <repo>/backend
      Coverage enabled with v8

 ✓ tests/unit/bookings.rules.test.ts (14 tests) 734ms
 ✓ tests/integration/health.test.ts (1 test) 1371ms
 ✓ tests/integration/errors.test.ts (4 tests) 1644ms
 ✓ tests/integration/authMiddleware.test.ts (9 tests) 2246ms
   ✓ authenticate (via GET /api/auth/me) (6)
     ✓ returns the current user for a valid Bearer token 390ms
 ✓ tests/integration/events.test.ts (16 tests) 3333ms
   ✓ POST /api/events (16)
     ✓ lets an admin create an event and returns it with an id 527ms
 ✓ tests/integration/myBookings.test.ts (10 tests) 3715ms
   ✓ GET /api/bookings/me (3)
     ✓ returns only the logged-in user's bookings, newest first, with event details 856ms
   ✓ POST /api/bookings/:id/cancel (7)
     ✓ lets the owner cancel: status becomes CANCELLED and seats are returned 317ms
 ✓ tests/integration/eventsQuery.test.ts (17 tests) 3854ms
   ✓ GET /api/events (2)
     ✓ lists only upcoming events, soonest first 458ms
 ✓ tests/integration/bookTickets.test.ts (14 tests) 3933ms
   ✓ POST /api/events/:id/book (14)
     ✓ books tickets, reduces seats by that amount and stores the booking 576ms
     ✓ never oversells when many users race for the last seats 545ms
 ✓ tests/integration/eventsAdmin.test.ts (23 tests) 4574ms
   ✓ PUT /api/events/:id (9)
     ✓ lets an admin update some fields and returns the updated event 556ms
 ✓ tests/integration/auth.test.ts (13 tests) 5829ms
   ✓ POST /api/auth/register (9)
     ✓ creates a user and returns 201 without exposing the password 679ms
     ✓ stores the password as a bcrypt hash, never in plain text 950ms
     ✓ rejects an email that is already registered with 409 609ms
     ✓ treats emails case-insensitively when checking for duplicates 492ms
     ✓ ignores a role in the request body, so nobody can self-register as admin 378ms
   ✓ POST /api/auth/login (4)
     ✓ returns 200 with a JWT and the public user for valid credentials 748ms
     ✓ accepts the email in any letter case 551ms
     ✓ returns the same 401 for a wrong password and an unknown email (no account enumeration) 646ms

 Test Files  10 passed (10)
      Tests  121 passed (121)
   Start at  12:44:24
   Duration  14.12s (tests 37%, import 35%, setup 24%, transform 2%, worker 1%)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   96.07 |     87.4 |   97.59 |   97.48 |                   
 src               |     100 |      100 |     100 |     100 |                   
  app.ts           |     100 |      100 |     100 |     100 |                   
 src/config        |     100 |      100 |     100 |     100 |                   
  env.ts           |     100 |      100 |     100 |     100 |                   
 src/middleware    |      98 |     92.3 |     100 |   97.95 |                   
  authenticate.ts  |     100 |      100 |     100 |     100 |                   
  errorHandler.ts  |     100 |      100 |     100 |     100 |                   
  requireAdmin.ts  |   83.33 |       75 |     100 |   83.33 | 7                 
  validate.ts      |     100 |     87.5 |     100 |     100 | 23                
 src/modules/auth  |   88.09 |       75 |     100 |   94.87 |                   
  ...controller.ts |     100 |      100 |     100 |     100 |                   
  auth.routes.ts   |     100 |      100 |     100 |     100 |                   
  auth.schemas.ts  |     100 |      100 |     100 |     100 |                   
  auth.service.ts  |      85 |       80 |     100 |   89.47 | 49-50             
  token.ts         |   77.77 |    66.66 |     100 |     100 | 21-22             
 ...dules/bookings |   97.46 |       85 |   95.83 |   98.48 |                   
  booking.model.ts |      75 |      100 |       0 |      75 | 14                
  ...controller.ts |     100 |      100 |     100 |     100 |                   
  ...ngs.routes.ts |     100 |      100 |     100 |     100 |                   
  ...ings.rules.ts |     100 |      100 |     100 |     100 |                   
  ...gs.schemas.ts |     100 |      100 |     100 |     100 |                   
  ...gs.service.ts |   97.91 |    78.57 |     100 |     100 | ...93,146,184,196 
 ...modules/events |      97 |    95.12 |     100 |    97.8 |                   
  event.model.ts   |     100 |      100 |     100 |     100 |                   
  ...controller.ts |     100 |      100 |     100 |     100 |                   
  events.routes.ts |     100 |      100 |     100 |     100 |                   
  ...ts.schemas.ts |     100 |      100 |     100 |     100 |                   
  ...ts.service.ts |   94.44 |    94.28 |     100 |   95.55 | 54-55             
 src/modules/users |     100 |      100 |     100 |     100 |                   
  user.model.ts    |     100 |      100 |     100 |     100 |                   
 src/shared        |   94.11 |       75 |    90.9 |   93.75 |                   
  errors.ts        |     100 |      100 |     100 |     100 |                   
  money.ts         |     100 |      100 |     100 |     100 |                   
  mongo.ts         |      75 |       40 |      50 |   66.66 | 8                 
-------------------|---------|----------|---------|---------|-------------------
```

## Frontend output

```text
RUN  v5.1.2 <repo>/frontend
      Coverage enabled with v8

 ✓ src/context/AuthContext.test.tsx (5 tests) 251ms
 ✓ src/components/RouteGuards.test.tsx (6 tests) 623ms
 ✓ src/components/EventCard.test.tsx (5 tests) 1170ms
   ✓ EventCard (5)
     ✓ shows the key event details 654ms
 ✓ src/components/Navbar.test.tsx (3 tests) 1311ms
   ✓ Navbar (3)
     ✓ shows the user name and the regular links 643ms
     ✓ logs out and returns to the login page 432ms
 ✓ src/App.test.tsx (5 tests) 1225ms
   ✓ App routing (5)
     ✓ sends visitors to the login page 556ms
     ✓ restores a saved session and shows the dashboard 381ms
 ✓ src/components/BookDialog.test.tsx (7 tests) 2236ms
   ✓ BookDialog (7)
     ✓ starts at 1 ticket and shows the total 513ms
     ✓ updates the total as the ticket count changes 441ms
     ✓ books the chosen number of tickets and reports the booking 497ms
 ✓ src/pages/MyBookingsPage.test.tsx (5 tests) 2333ms
   ✓ MyBookingsPage (5)
     ✓ lists the user's bookings with tickets, total and status 681ms
     ✓ only offers Cancel on bookings that can still be cancelled 330ms
     ✓ cancels after confirmation and shows the booking as cancelled 748ms
     ✓ keeps the booking and shows why if cancelling fails 502ms
 ✓ src/pages/DashboardPage.test.tsx (5 tests) 3864ms
   ✓ DashboardPage (5)
     ✓ lists upcoming events 1202ms
     ✓ searches with the chosen filters 1667ms
     ✓ shows a friendly empty state when nothing matches 492ms
     ✓ books tickets and updates the seats shown on the card 425ms
 ✓ src/pages/RegisterPage.test.tsx (3 tests) 4526ms
   ✓ RegisterPage (3)
     ✓ requires a password of at least 8 characters 2597ms
     ✓ creates the account, which logs the user in, then goes to the dashboard 1080ms
     ✓ shows a server error next to the field it belongs to 838ms
 ✓ src/pages/LoginPage.test.tsx (5 tests) 4706ms
   ✓ LoginPage (5)
     ✓ shows field errors and does not call the API when the form is empty 1376ms
     ✓ rejects an invalid email address before submitting 1225ms
     ✓ logs in with the entered credentials and goes to the dashboard 787ms
     ✓ returns to the page the user originally asked for 675ms
     ✓ shows the server error when the credentials are wrong 635ms
 ✓ src/api/client.test.ts (7 tests) 52ms
 ✓ src/utils/format.test.ts (4 tests) 26ms
 ✓ src/utils/eventStatus.test.ts (6 tests) 14ms
 ✓ src/pages/AdminEventsPage.test.tsx (8 tests) 6010ms
   ✓ AdminEventsPage (8)
     ✓ lists events with their code, seats and price 695ms
     ✓ validates the new-event form before calling the API 990ms
     ✓ creates an event and adds it to the table 2324ms
     ✓ shows a duplicate event code error on the code field 1046ms
     ✓ edits an event using a form pre-filled with its details 426ms

 Test Files  14 passed (14)
      Tests  74 passed (74)
   Start at  12:45:53
   Duration  16.68s (environment 52%, tests 20%, setup 13%, import 12%, worker 2%, transform 1%)

Environment  jsdom was created 14 times · 72.75s total, 52% of tracked time
             create it once per worker with pool: 'vmThreads' (keeps per-file isolation) or isolate: false (shares it across files)
             learn more: https://vitest.dev/guide/improving-performance#test-environments

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |    87.6 |     80.6 |   82.32 |   89.59 |                   
 src               |     100 |      100 |     100 |     100 |                   
  App.tsx          |     100 |      100 |     100 |     100 |                   
 src/api           |   56.89 |       60 |   31.81 |      58 |                   
  client.ts        |   96.66 |       90 |    87.5 |     100 | 71-72             
  endpoints.ts     |   11.11 |        0 |       0 |    12.5 | 6-29,33-44,48-50  
  types.ts         |     100 |      100 |     100 |     100 |                   
 src/components    |   89.11 |    85.71 |    87.3 |    90.9 |                   
  ...atsDialog.tsx |   82.35 |    63.63 |     100 |   82.35 | 24-25,32          
  AppLayout.tsx    |     100 |      100 |     100 |     100 |                   
  AuthLayout.tsx   |     100 |      100 |     100 |     100 |                   
  BookDialog.tsx   |      80 |     62.5 |      50 |   88.23 | 59-70             
  ...irmDialog.tsx |     100 |      100 |     100 |     100 |                   
  EventCard.tsx    |     100 |    91.66 |     100 |     100 | 47                
  ...ormDialog.tsx |   92.68 |       80 |     100 |   91.89 | 108-111           
  Modal.tsx        |   88.88 |       50 |     100 |     100 | 16                
  Navbar.tsx       |     100 |      100 |     100 |     100 |                   
  RouteGuards.tsx  |   93.75 |       90 |     100 |     100 | 23                
  ...chFilters.tsx |      75 |      100 |   71.42 |   69.23 | 63,93-121         
  ui.tsx           |     100 |      100 |     100 |     100 |                   
 src/context       |   90.16 |     64.7 |   86.36 |     100 |                   
  AuthContext.tsx  |   95.12 |       70 |     100 |     100 | 36-80             
  ToastContext.tsx |      80 |    57.14 |   66.66 |     100 | 43-57             
 src/pages         |   92.57 |    78.94 |   89.83 |   93.08 |                   
  ...ventsPage.tsx |   94.23 |    80.76 |   91.66 |   93.47 | 35,78-79          
  ...boardPage.tsx |   87.87 |    84.61 |   72.72 |   87.87 | 61-62,83,116      
  LoginPage.tsx    |     100 |       90 |     100 |     100 | 38                
  ...kingsPage.tsx |   93.54 |    76.31 |    90.9 |   96.42 | 37                
  NotFoundPage.tsx |     100 |      100 |     100 |     100 |                   
  RegisterPage.tsx |   88.23 |    64.28 |     100 |   89.28 | 52-55             
 src/utils         |     100 |    94.44 |     100 |     100 |                   
  categories.ts    |     100 |      100 |     100 |     100 |                   
  eventStatus.ts   |     100 |      100 |     100 |     100 |                   
  format.ts        |     100 |    83.33 |     100 |     100 | 33                
  validation.ts    |     100 |      100 |     100 |     100 |                   
-------------------|---------|----------|---------|---------|-------------------
```