# Prompt log

Each prompt I typed (see [chat-export.md](chat-export.md)) mapped to the commits it produced. Times are IST on 12 Dec 2026.

| # | Time | My prompt (short) | What happened | Commits |
|---|---|---|---|---|
| 1 | 11:56 | "can we start?" + repo URL | Started in the empty repo. | `39c026d` |
| 2 | 11:56 | "can we use mongoDB and mongoose?" | MongoDB Atlas with Mongoose; tests use an in-memory replica set so transactions work. | `a3ca3e6` |
| 3, 4 | 12:01 | Atlas credentials, then "mongo creds env" | Connection string kept in a git-ignored `backend/.env`, never committed. | none |
| 1 to 4 | 12:03 to 12:24 | (building the backend) | Health, auth, events, bookings, add seats, cancel, delete guard, JSON errors, seed script. | `6cc4dfa` to `d635d81` (36 commits) |
| 1 to 4 | 12:28 to 12:45 | (building the frontend) | API client, auth pages, dashboard, booking dialog, my bookings, admin page, navbar, CI and deploy config. | `4fcc7e5` to `f94965b` (19 commits) |
| 5 | 12:49 | "continue" | README, test report and screenshots. | `37c07fa` |
| 6 | 12:51 | "do further work accordingly and carefully" | Checked the README against the history, moved the API to a Vercel function, tested it locally first, fixed the build. | `893c256`, `70ba120`, `00cefa9` |
| 7, 8 | 12:55 to 13:01 | "use ... account of vercel", "logged in" | Deployed both apps to my Vercel account and added live links. | `412f96c` |
| 9 | 13:13 | "all things done?" | Status check. | none |
| 10 | 13:14 | "can we improve UI and UX? ... make it animated?" | Animated, accessible UI with Motion. | `881dffc` to `086547b` (9 commits) |
| 11 | 13:15 | "click each and every button and check all validation and security issues ..." | Full audit; every fix test first. | `4de36f2` to `39bdc16` (16 commits) |
| 12 | 14:08 | "all done?" | Final check: pushed, CI green, live site up. | none |
| 13, 14 | 14:10 onwards | Export the chat, finish My AI Usage, start the export at the coding work | This folder and the README section. | `e76cb80` and the next `docs` commit |

Every commit the AI helped write has a `Co-authored-by: Aside <AI@users.noreply.github.com>` trailer.
