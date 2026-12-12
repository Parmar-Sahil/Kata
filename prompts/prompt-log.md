# Prompt log

How each prompt I gave the AI turned into commits. Times are IST on 12 Dec 2026. The full prompts and replies are in [chat-export.md](chat-export.md).

| # | Time | My prompt (short) | What happened | Commits |
|---|---|---|---|---|
| 1 | 11:29 | "can you find incubyte assessment email" | Found the assessment email in Gmail. | none |
| 2 | 11:33 | "can you read it?" | Read the brief (Event Ticket Booking kata), deadline and submission form. | none |
| 3 | 11:35 | "make a complete plan ... how to commit and push, TDD of each step" | Plan: phases P0 to P6, a test list per feature, red/green/refactor commit rules, Conventional Commits, push after each phase. | none |
| 4 | 11:48 | Form asks for CGPI, resume and three written answers; my draft answers | Tightened my answers for the form (not part of the repo). | none |
| 5 | 11:56 | "can we start?" + repo URL | Started in the empty repo. | `39c026d` |
| 6 | 11:56 | "can we use mongoDB and mongoose?" | Switched the plan to MongoDB Atlas + Mongoose; transactions need a replica set, so tests use an in-memory replica set. | `a3ca3e6` |
| 7, 8 | 12:01 | Atlas credentials, then "mongo creds env" | Put the connection string in a git-ignored `backend/.env`, never in commits. | none |
| 5 to 8 | 12:03 to 12:24 | (building) | Backend, test first: health, register, login, JWT middleware, events CRUD and search, pure booking rules, atomic booking (8 parallel requests for 3 seats), add seats, my bookings and cancel, delete guard, JSON errors, seed script. | `6cc4dfa` to `d635d81` (36 commits) |
| 5 to 8 | 12:28 to 12:45 | (building) | Frontend, test first: helpers, API client, auth pages and route guards, dashboard and booking dialog, my bookings, admin page, navbar and routing. CI workflow for both packages and first deploy config. | `4fcc7e5` to `f94965b` (19 commits) |
| 9 | 12:49 | "continue" | README, test report and screenshots. | `37c07fa` |
| 10 | 12:51 | "i am getting this type of error so please do furture work accordingly and carefully" | Slowed down: checked the README's claims against the commit history, then moved the API to a Vercel serverless function, tested the entry locally against Atlas before deploying, and fixed the build to install dev dependencies. | `893c256`, `70ba120`, `00cefa9` |
| 11, 12 | 12:55 to 13:01 | "use sahilparmar7033030@gmail.com account of vercel", "logged in" | Deployed API and frontend to my own Vercel account; added live links. | `412f96c` |
| 13 | 13:13 | "all things done?" | Status check, listed what was left. | none |
| 14 | 13:14 | "can we improve UI and UX? ... make it animated?" | Motion library: spring dialogs, toasts, nav pill, dashboard hero, category chips, skeletons, booking tabs, ticket-style cards, animated admin table. New behaviour went red then green. | `881dffc` to `086547b` (9 commits) |
| 15 | 13:15 | "click each and every button and check all validation and security issues ... fix all UIUX and functional issues" | Clicked through every page and probed the API. Fixed: clearer validation messages, 10-ticket cap, seat total cap, strict ISO dates, 72-byte password limit, HS256-only tokens, 415 for bad encodings, transactional delete, rate limiting (only failed logins count), focus-trapped dialogs, inline search range errors, editable ticket box, changed-fields-only edits, arrow-key tabs. | `4de36f2` to `39bdc16` (16 commits) |
| 16 | 14:08 | "all done?" | Final check: everything pushed, CI green, live site up. | none |
| 17 | 14:10 | "export this chat ... replace the TODO ... according to commit and my prompts" | This folder and the README's "My AI Usage" section. | this `docs` commit |

Every commit the AI helped write has a `Co-authored-by: Aside <AI@users.noreply.github.com>` trailer.
