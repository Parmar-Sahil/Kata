# Test report

Generated on 12 Dec 2026 (frontend re-run 14:47 IST) from `npm run test:coverage` in each package (Windows 11, Node 26). CI runs the same suites on Ubuntu with Node 22 on every push.

| Suite | Test files | Tests | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|---|
| Backend (Vitest + Supertest + in-memory MongoDB replica set) | 12 | 137 passed | 96.73% | 86.87% | 97.87% | 97.71% |
| Frontend (Vitest + React Testing Library + jsdom) | 20 | 125 passed | 89.31% | 84.54% | 88.69% | 91.24% |

Notes:
- The backend tests talk to a real `mongod` (started by `mongodb-memory-server` as a single-node replica set), so transactions and the atomic seat update run exactly as in production. Nothing is mocked below the HTTP layer.
- `src/modules/bookings/bookings.rules.ts` (the pure booking and cancellation rules) has 100% coverage.
- Excluded from backend coverage: `src/server.ts` (startup), `src/lib/db.ts` (connection wiring) and `src/scripts/seed.ts`. They are exercised by running the app.
- Excluded from frontend coverage: `src/main.tsx` and test helpers. `src/api/endpoints.ts` is low because page tests mock it on purpose; `client.ts` (the fetch wrapper) is tested directly.

## Backend output

```text

 RUN  v5.1.2 <repo>/backend
      Coverage enabled with v8

 ✓ tests/integration/health.test.ts (1 test) 2132ms
 ✓ tests/integration/errors.test.ts (4 tests) 3067ms
 ✓ tests/integration/authMiddleware.test.ts (9 tests) 3963ms
   ✓ authenticate (via GET /api/auth/me) (6)
     ✓ returns the current user for a valid Bearer token 565ms
     ✓ returns 401 when the user behind a valid token no longer exists 583ms
 ✓ tests/integration/hardening.test.ts (10 tests) 5353ms
   ✓ validation messages (1)
     ✓ returns the first field problem as the error message, not a generic one 522ms
   ✓ booking limits (1)
     ✓ refuses more than 10 tickets in one booking 321ms
   ✓ add seats limit (1)
     ✓ refuses to push the total above the seat limit and leaves seats unchanged 1054ms
   ✓ event start dates (3)
     ✓ rejects a date without time and asks for a full ISO date-time 362ms
   ✓ passwords (1)
     ✓ rejects passwords longer than bcrypt can use (72 bytes) 332ms
 ✓ tests/integration/eventsAdmin.test.ts (23 tests) 7035ms
   ✓ PUT /api/events/:id (9)
     ✓ lets an admin update some fields and returns the updated event 782ms
     ✓ rejects an invalid price with 400 707ms
   ✓ DELETE /api/events/:id (5)
     ✓ allows deleting an event whose bookings were all cancelled 335ms
 ✓ tests/integration/events.test.ts (16 tests) 7526ms
   ✓ POST /api/events (16)
     ✓ lets an admin create an event and returns it with an id 1155ms
     ✓ rejects missing name with 400 314ms
     ✓ rejects unknown category with 400 525ms
     ✓ rejects invalid date with 400 448ms
     ✓ rejects a duplicate event code with 409, ignoring letter case 384ms
 ✓ tests/unit/bookings.rules.test.ts (14 tests) 624ms
 ✓ tests/integration/myBookings.test.ts (10 tests) 8786ms
   ✓ GET /api/bookings/me (3)
     ✓ returns only the logged-in user's bookings, newest first, with event details 2125ms
     ✓ marks bookings for events that have started as not cancellable 619ms
     ✓ returns 401 without a token 312ms
   ✓ POST /api/bookings/:id/cancel (7)
     ✓ lets the owner cancel: status becomes CANCELLED and seats are returned 1065ms
     ✓ returns 403 when someone else tries to cancel, and changes nothing 743ms
     ✓ cannot cancel the same booking twice, and seats are only returned once 600ms
     ✓ returns seats only once even if two cancel requests race 500ms
     ✓ cannot cancel once the event has started 369ms
 ✓ tests/integration/bookTickets.test.ts (14 tests) 9274ms
   ✓ POST /api/events/:id/book (14)
     ✓ books tickets, reduces seats by that amount and stores the booking 1269ms
     ✓ can book every remaining seat 741ms
     ✓ keeps the price paid even if the admin changes the ticket price later 1148ms
     ✓ rejects zero tickets with 400 and leaves seats unchanged 439ms
     ✓ rejects more tickets than seats available with 409 and leaves seats unchanged 418ms
     ✓ rejects booking a sold-out event with 409 305ms
     ✓ rejects booking an event that has already started with 409 328ms
     ✓ never oversells when many users race for the last seats 1190ms
 ✓ tests/integration/auth.test.ts (13 tests) 9344ms
   ✓ POST /api/auth/register (9)
     ✓ creates a user and returns 201 without exposing the password 917ms
     ✓ stores the password as a bcrypt hash, never in plain text 1043ms
     ✓ rejects an email that is already registered with 409 570ms
     ✓ treats emails case-insensitively when checking for duplicates 534ms
     ✓ ignores a role in the request body, so nobody can self-register as admin 481ms
   ✓ POST /api/auth/login (4)
     ✓ returns 200 with a JWT and the public user for valid credentials 939ms
     ✓ accepts the email in any letter case 840ms
     ✓ returns the same 401 for a wrong password and an unknown email (no account enumeration) 1754ms
 ✓ tests/integration/eventsQuery.test.ts (17 tests) 8995ms
   ✓ GET /api/events (2)
     ✓ lists only upcoming events, soonest first 899ms
     ✓ returns 401 without a token 370ms
   ✓ GET /api/events/search (15)
     ✓ finds events by partial name, ignoring case 726ms
     ✓ finds events by partial venue 659ms
     ✓ filters by category, ignoring case 442ms
     ✓ filters by an inclusive date range 1036ms
     ✓ filters by an inclusive price range in rupees 615ms
     ✓ combines filters with AND 330ms
     ✓ never returns past events 376ms
     ✓ rejects a negative price with 400 559ms
     ✓ rejects from after to with 400 329ms
 ✓ tests/integration/rateLimit.test.ts (6 tests) 11272ms
   ✓ rate limiting (6)
     ✓ blocks repeated login attempts for the same email with 429 2236ms
     ✓ only counts failed logins, so signing in and out repeatedly never locks someone out 317ms
     ✓ counts login attempts per email, so other accounts are not locked out 2020ms
     ✓ limits account sign-ups 1112ms
     ✓ limits booking requests and leaves seats untouched when blocked 449ms
     ✓ does not limit anything when the limits are switched off (the test default) 2949ms

 Test Files  12 passed (12)
      Tests  137 passed (137)
   Start at  14:04:54
   Duration  24.42s (tests 46%, import 25%, setup 25%, transform 3%, worker 1%)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   96.73 |    86.87 |   97.87 |   97.71 |                   
 src               |     100 |      100 |     100 |     100 |                   
  app.ts           |     100 |      100 |     100 |     100 |                   
 src/config        |     100 |       50 |     100 |     100 |                   
  env.ts           |     100 |       50 |     100 |     100 | 16                
 src/middleware    |   98.48 |    86.36 |     100 |   98.41 |                   
  authenticate.ts  |     100 |      100 |     100 |     100 |                   
  errorHandler.ts  |     100 |    93.75 |     100 |     100 | 21                
  rateLimit.ts     |     100 |       75 |     100 |     100 | 20,54             
  requireAdmin.ts  |   83.33 |       75 |     100 |   83.33 | 7                 
  validate.ts      |     100 |       80 |     100 |     100 | 19-28             
 src/modules/auth  |   91.11 |    81.25 |     100 |   95.23 |                   
  ...controller.ts |     100 |      100 |     100 |     100 |                   
  auth.routes.ts   |     100 |      100 |     100 |     100 |                   
  auth.schemas.ts  |     100 |      100 |     100 |     100 |                   
  auth.service.ts  |      85 |       80 |     100 |   89.47 | 49-50             
  token.ts         |      90 |    83.33 |     100 |     100 | 27                
 ...dules/bookings |    97.5 |       85 |   95.83 |    98.5 |                   
  booking.model.ts |      75 |      100 |       0 |      75 | 14                
  ...controller.ts |     100 |      100 |     100 |     100 |                   
  ...ngs.routes.ts |     100 |      100 |     100 |     100 |                   
  ...ings.rules.ts |     100 |      100 |     100 |     100 |                   
  ...gs.schemas.ts |     100 |      100 |     100 |     100 |                   
  ...gs.service.ts |   97.91 |    78.57 |     100 |     100 | ...93,146,184,196 
 ...modules/events |   97.11 |    95.34 |     100 |   97.87 |                   
  event.model.ts   |     100 |      100 |     100 |     100 |                   
  ...controller.ts |     100 |      100 |     100 |     100 |                   
  events.routes.ts |     100 |      100 |     100 |     100 |                   
  ...ts.schemas.ts |     100 |      100 |     100 |     100 |                   
  ...ts.service.ts |   94.73 |    94.59 |     100 |   95.74 | 55-56             
 src/modules/users |     100 |      100 |     100 |     100 |                   
  user.model.ts    |     100 |      100 |     100 |     100 |                   
 src/shared        |   94.73 |    78.57 |   91.66 |   94.44 |                   
  errors.ts        |     100 |      100 |     100 |     100 |                   
  money.ts         |     100 |      100 |     100 |     100 |                   
  mongo.ts         |   83.33 |    57.14 |   66.66 |      80 | 7                 
-------------------|---------|----------|---------|---------|-------------------
```

## Frontend output

```text

 RUN  v5.1.2 <repo>/frontend
      Coverage enabled with v8

 ✓ src/App.test.tsx (5 tests) 1863ms
   ✓ App routing (5)
     ✓ sends visitors to the login page 763ms
     ✓ restores a saved session and shows the dashboard 521ms
     ✓ sends logged-in users away from the login page 473ms
 ✓ src/components/AddSeatsDialog.test.tsx (3 tests) 3405ms
   ✓ AddSeatsDialog (3)
     ✓ formats the count on the button and uses the singular for one seat 1952ms
     ✓ clears an old error as soon as the value is edited 667ms
     ✓ refuses a number that would take the event past the seat limit 776ms
 ✓ src/components/DatePicker.test.tsx (7 tests) 4686ms
   ✓ DatePicker (7)
     ✓ shows the chosen date, or a placeholder when empty 393ms
     ✓ opens a calendar on the chosen month and picks a day 1032ms
     ✓ disables days before the minimum and months entirely before it 654ms
     ✓ moves between months 1237ms
     ✓ clears the date 430ms
     ✓ supports the keyboard: focus starts on the chosen day, arrows move, Enter picks, Escape closes 815ms
 ✓ src/components/BookDialog.test.tsx (15 tests) 4887ms
   ✓ BookDialog (7)
     ✓ starts at 1 ticket and shows the total 663ms
     ✓ updates the total as the ticket count changes 389ms
     ✓ does not allow more tickets than seats available 460ms
     ✓ books the chosen number of tickets and reports the booking 619ms
     ✓ closes on Cancel 374ms
   ✓ BookDialog ticket input (4)
     ✓ caps a booking at 10 tickets even when more seats are left 545ms
   ✓ BookDialog limit while typing (3)
     ✓ clears the message once the number is back in range 364ms
 ✓ src/components/SearchFilters.test.tsx (10 tests) 5401ms
   ✓ SearchFilters validation (4)
     ✓ flags a max price below the min price next to the field and does not search 819ms
     ✓ flags a negative price 312ms
     ✓ clears the message once the range is fixed and then searches 883ms
   ✓ SearchFilters past dates (3)
     ✓ does not offer days before today in the date pickers 1005ms
   ✓ SearchFilters automatic search (3)
     ✓ searches once, on its own, after typing stops 689ms
     ✓ searches straight away when a category is picked 326ms
     ✓ does not search an impossible range on its own, and says why 780ms
 ✓ src/pages/MyBookingsPage.test.tsx (8 tests) 5014ms
   ✓ MyBookingsPage (6)
     ✓ lists the user's bookings with tickets, total and status 972ms
     ✓ only offers Cancel on bookings that can still be cancelled 423ms
     ✓ cancels after confirmation and shows the booking as cancelled 1141ms
     ✓ keeps the booking and shows why if cancelling fails 853ms
     ✓ filters bookings with Upcoming, Past and Cancelled tabs that show counts 1029ms
   ✓ MyBookingsPage tabs keyboard support (2)
     ✓ moves between tabs with the arrow keys and keeps only the selected tab in the Tab order 406ms
 ✓ src/components/EventFormDialog.test.tsx (6 tests) 7078ms
   ✓ EventFormDialog (4)
     ✓ sends only the fields that changed, so seats booked meanwhile are not overwritten 2317ms
     ✓ does not call the API when nothing changed 368ms
     ✓ lets an admin fix the name of a started event without touching its date 640ms
     ✓ checks text lengths and number limits before sending 2338ms
   ✓ EventFormDialog date and time (2)
     ✓ asks for a time once a date is picked 1004ms
     ✓ offers times every 30 minutes and keeps an existing odd time 397ms
 ✓ src/pages/LoginPage.test.tsx (5 tests) 7220ms
   ✓ LoginPage (5)
     ✓ shows field errors and does not call the API when the form is empty 1047ms
     ✓ rejects an invalid email address before submitting 1794ms
     ✓ logs in with the entered credentials and goes to the dashboard 1364ms
     ✓ returns to the page the user originally asked for 1390ms
     ✓ shows the server error when the credentials are wrong 1611ms
 ✓ src/pages/RegisterPage.test.tsx (5 tests) 10205ms
   ✓ RegisterPage (3)
     ✓ requires a password of at least 8 characters 2956ms
     ✓ creates the account, which logs the user in, then goes to the dashboard 2124ms
     ✓ shows a server error next to the field it belongs to 2092ms
   ✓ RegisterPage limits (2)
     ✓ rejects passwords longer than 72 characters with a clear message 1315ms
     ✓ rejects names longer than 100 characters 1709ms
 ✓ src/pages/DashboardPage.test.tsx (9 tests) 11976ms
   ✓ DashboardPage (7)
     ✓ lists upcoming events 1894ms
     ✓ searches with the chosen filters 2939ms
     ✓ shows a friendly empty state when nothing matches 1248ms
     ✓ books tickets and updates the seats shown on the card 1451ms
     ✓ filters by category with one tap on a chip, and "All" resets it 997ms
   ✓ DashboardPage search timing (2)
     ✓ searches by itself shortly after the user stops typing 1215ms
     ✓ shows the latest search even if an older, slower one finishes last 1820ms
 ✓ src/pages/AdminEventsPage.test.tsx (8 tests) 13681ms
   ✓ AdminEventsPage (8)
     ✓ lists events with their code, seats and price 800ms
     ✓ validates the new-event form before calling the API 1868ms
     ✓ creates an event and adds it to the table 5343ms
     ✓ shows a duplicate event code error on the code field 3322ms
     ✓ edits an event using a form pre-filled with its details 1140ms
     ✓ explains when an event cannot be deleted because it has bookings 391ms
     ✓ adds seats to an event 518ms
 ✓ src/components/Select.test.tsx (5 tests) 1235ms
   ✓ Select (5)
     ✓ opens a listbox on click and picks an option 447ms
 ✓ src/context/AuthContext.test.tsx (5 tests) 251ms
 ✓ src/components/Modal.test.tsx (3 tests) 1028ms
   ✓ Modal focus handling (3)
     ✓ moves focus into the dialog when it opens 604ms
     ✓ keeps Tab and Shift+Tab inside the dialog 303ms
 ✓ src/api/client.test.ts (7 tests) 52ms
 ✓ src/utils/format.test.ts (4 tests) 64ms
 ✓ src/components/Navbar.test.tsx (3 tests) 909ms
   ✓ Navbar (3)
     ✓ shows the user name and the regular links 559ms
 ✓ src/components/RouteGuards.test.tsx (6 tests) 492ms
 ✓ src/components/EventCard.test.tsx (5 tests) 809ms
   ✓ EventCard (5)
     ✓ shows the key event details 509ms
 ✓ src/utils/eventStatus.test.ts (6 tests) 15ms

 Test Files  20 passed (20)
      Tests  125 passed (125)
   Start at  14:46:15
   Duration  30.82s (environment 36%, tests 28%, setup 20%, import 13%, worker 1%, transform 1%)

Environment  jsdom was created 20 times · 101.52s total, 36% of tracked time
             create it once per worker with pool: 'vmThreads' (keeps per-file isolation) or isolate: false (shares it across files)
             learn more: https://vitest.dev/guide/improving-performance#test-environments

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   89.31 |    84.54 |   88.69 |   91.24 |                   
 src               |     100 |      100 |     100 |     100 |                   
  App.tsx          |     100 |      100 |     100 |     100 |                   
 src/api           |   56.89 |       60 |   31.81 |      58 |                   
  client.ts        |   96.66 |       90 |    87.5 |     100 | 71-72             
  endpoints.ts     |   11.11 |        0 |       0 |    12.5 | 6-29,33-44,48-50  
  types.ts         |     100 |      100 |     100 |     100 |                   
 src/components    |   89.09 |    86.95 |   91.89 |   91.49 |                   
  ...atsDialog.tsx |      96 |    89.47 |     100 |   95.65 | 44                
  AppLayout.tsx    |     100 |      100 |     100 |     100 |                   
  AuthLayout.tsx   |     100 |      100 |     100 |     100 |                   
  BookDialog.tsx   |   94.59 |       90 |      90 |   97.14 | 93                
  ...goryChips.tsx |     100 |      100 |     100 |     100 |                   
  ...irmDialog.tsx |     100 |      100 |     100 |     100 |                   
  DatePicker.tsx   |   89.88 |    88.15 |   92.85 |    92.4 | 103-106,113,237   
  EventCard.tsx    |     100 |    93.75 |     100 |     100 | 57                
  ...dSkeleton.tsx |     100 |      100 |     100 |     100 |                   
  ...ormDialog.tsx |   86.66 |    81.48 |   95.45 |   93.65 | 170-173,201       
  Modal.tsx        |   97.67 |     86.2 |     100 |     100 | 34,50-54          
  Navbar.tsx       |     100 |      100 |     100 |     100 |                   
  RouteGuards.tsx  |   93.75 |       90 |     100 |     100 | 23                
  ...chFilters.tsx |   86.36 |    97.22 |   77.27 |   85.18 | ...29-150,172-205 
  Select.tsx       |   71.01 |    73.68 |   81.25 |   72.13 | 85-95,108-117     
  popover.ts       |   96.96 |    73.91 |     100 |     100 | 23-35             
  ui.tsx           |     100 |      100 |     100 |     100 |                   
 src/context       |   95.08 |     64.7 |     100 |     100 |                   
  AuthContext.tsx  |   95.12 |       70 |     100 |     100 | 36-80             
  ToastContext.tsx |      95 |    57.14 |     100 |     100 | 50-65             
 src/pages         |   93.21 |    80.47 |   91.78 |   94.41 |                   
  ...ventsPage.tsx |   94.33 |    80.76 |      92 |   93.61 | 37,80-81          
  ...boardPage.tsx |   89.58 |    88.09 |   78.57 |    90.9 | 83-84,102,152     
  LoginPage.tsx    |     100 |       90 |     100 |     100 | 38                
  ...kingsPage.tsx |   95.08 |    77.33 |   95.23 |   98.14 | 76                
  NotFoundPage.tsx |     100 |      100 |     100 |     100 |                   
  RegisterPage.tsx |   88.23 |    68.75 |     100 |   89.28 | 54-57             
 src/utils         |     100 |    97.56 |     100 |     100 |                   
  categories.ts    |     100 |      100 |     100 |     100 |                   
  eventStatus.ts   |     100 |      100 |     100 |     100 |                   
  format.ts        |     100 |    88.88 |     100 |     100 | 33                
  limits.ts        |     100 |      100 |     100 |     100 |                   
  motion.ts        |     100 |      100 |     100 |     100 |                   
  ...ctOptions.tsx |     100 |      100 |     100 |     100 |                   
  validation.ts    |     100 |      100 |     100 |     100 |                   
-------------------|---------|----------|---------|---------|-------------------
```
