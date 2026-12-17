# HelmLock API Contract

This is the list of every request the HelmLock app sends, and what the HelmLock server answers.

The server is a separate project, `helmlock-server` (Node.js + Express), hosted on Render. It saves its data in an online Neon PostgreSQL database.
The app also has a practice backend (`src/api/fake.js`) that follows these same shapes with no internet. **Where this file and `fake.js` disagree, `fake.js` is the source of truth for the shapes, and `helmlock-server/lib/*.js` is the source of truth for the rules.**

To use the real server, set `USE_FAKE_API = false` and `API_URL = 'https://helmlock-server.onrender.com'` in `src/config.js`.

---

## Basics

- **Base URL:** `{API_URL}/api` (example: `https://helmlock-server.onrender.com/api`)
- **Headers on every request:** `Accept: application/json`, `Content-Type: application/json`
- **Logged-in requests:** `Authorization: Bearer {token}` (the token comes from `/login` or `/register`; it is a random 64-character code)
- **Login lifetime:** a token stays valid for `TOKEN_DAYS` days (default 30). After that, or after `/logout`, the server answers 401 and the app must send the person back to the login screen.
- **Dates:** ISO 8601 strings, e.g. `"2026-10-20T09:05:00+08:00"`. The server runs on Philippine time (`Asia/Manila`).
- **Times sent by the app** when reserving: `"HH:mm"` for **today**, e.g. `"09:05"`.
- **Free hosting:** the server sleeps after 15 minutes without traffic and needs up to about a minute to wake. A keep-alive monitor calls `GET /up` every 5 minutes. The app waits up to 60 seconds before it shows "Can't reach the server".

### Errors
| Status | When | Body |
|---|---|---|
| 422 | Form or rule error (wrong password, email already used, already reserved, blocked, locker taken, closed hours...) | `{ "message": "...", "errors": { "field": ["message"] } }` |
| 401 | Not logged in, bad token, or expired login | `{ "message": "Unauthenticated." }` |
| 403 | Student calling an admin route | `{ "message": "Admins only." }` |
| 404 | Not found, or not the student's own reservation | `{ "message": "..." }` |
| 429 | Too many tries (rate limit) | `{ "message": "..." }` |

For **rule errors** (already reserved, blocked, locker taken), the server sends 422 with the field the app shows it under.
Example: `{ "message": "You already have an active reservation.", "errors": { "locker_id": ["You already have an active reservation."] } }`

---

## Rules (one place, the server settings)

These must be the same in the server (Render environment) and in `RULES` / `LATE` in the app (`src/config.js`, `src/utils/lateRules.js`).

| Rule | Value | Server setting |
|---|---|---|
| Opening hours | 7:00 AM to 9:00 PM | `OPEN_HOUR=7`, `CLOSE_HOUR=21` |
| Drop-off fee (IN) | ₱5 | `DROP_OFF_FEE` |
| Retrieval fee (OUT) | ₱5 per reserved hour | `HOURLY_FEE` |
| Late grace period | 15 minutes | `LATE_GRACE_MINUTES` |
| Late fee | ₱5 per late hour | `LATE_FEE_PER_HOUR` |
| Late fee maximum | ₱50 | `MAX_LATE_FEE` |
| Left overnight (still inside after 9 PM on the retrieval day) | flat ₱50 late fee | (uses `MAX_LATE_FEE`) |
| Reservation expires if the helmet is not stored | 15 minutes after the drop-off time | – |
| Reserve ahead | up to 60 minutes | – |
| Longest storage | 12 hours | – |
| Missed reservations before a block | 3, block lasts 24 hours | – |

The cabinet does **not** open outside opening hours (it answers "Lockers closed"). The admin master QR in the cabinet firmware is the only exception.

---

## Shared objects

**User**
```json
{ "id": 2, "name": "Juan Dela Cruz", "mobile": "09171234567",
  "email": "juan.delacruz@gmail.com", "role": "student", "no_show_count": 1, "blocked_until": null, "created_at": "..." }
```
`role` is `student` or `admin`. Admins have `mobile: null`. Login is by **email**.

**Reservation**
```json
{ "id": 15, "locker": { "id": 2, "number": "02", "location": "USTP CDO Campus" },
  "start_time": "...", "end_time": "...", "arrive_by": "...",
  "status": "reserved", "stored_at": null, "retrieved_at": null,
  "is_late": false, "created_at": "...",
  "fees": { "hours": 3, "late_hours": 0, "overnight": false, "drop_off": 5, "retrieval": 15, "late_fee": 0,
            "due_at_retrieval": 15, "total": 20 } }
```
`status`: `reserved` | `stored` | `completed` | `expired` | `cancelled`.
`is_late` = status is `stored` and now is past `end_time`.

**Pricing (the `fees` object).** The server computes it (`lib/pricing.js`) and the app computes the same way in `src/utils/pricing.js` for practice mode:
- `hours` = reserved hours, rounded up: `ceil((end_time - start_time) / 60 min)`, at least 1.
- `drop_off` = ₱5 (paid at the locker when the helmet is stored).
- `retrieval` = `hours × ₱5` (paid at the locker when the helmet is taken out).
- `late_hours` = 0 if the helmet is taken out at most 15 minutes after `end_time`; otherwise `ceil(minutes late / 60)`.
  Count late time up to now while `stored`, and up to `retrieved_at` once `completed`. Always 0 for other statuses.
- `late_fee` = `late_hours × ₱5`, never more than ₱50. If the helmet is still inside after closing time (9 PM) on its retrieval day, `late_fee` is the flat ₱50 and `overnight` is `true`. If `late_hours` is 0, `late_fee` is 0.
- `due_at_retrieval` = `retrieval + late_fee`. `total` = `drop_off + due_at_retrieval`.
- The cabinet asks for `due_at_retrieval` in coins before it opens the door on an OUT scan.

In admin lists, the reservation also has `"user": { "id": 2, "name": "...", "email": "..." }`.

**QR**
```json
{ "type": "in", "token": "64-character random hex", "used_at": null, "usable": true }
```
Each QR works once. A new OUT QR cancels the old one.

**Scan result** (the shape the cabinet gets)
```json
{ "ok": true, "action": "store", "message": "Door open. Store your helmet.",
  "lcd": ["Door open", "Store helmet"], "locker": "02" }
```
`action`: `store` | `retrieve` | `pay` | `null`. A `pay` answer means the QR is fine but there are not enough coins; the message says how much is needed. `store` and `retrieve` answers also have `"paid"` (pesos paid) and, with `dry: true`, `"due"`. A `retrieve` answer also has `"late_fee"` (how much of the payment was the late fee).
`lcd` is two lines of at most 16 characters each.

---

## Auth (no token needed except logout and me)

| Method | Path | Send | Answer |
|---|---|---|---|
| POST | `/login` | `{ email, password }` | `{ token, user }` (422 on `email` or `password` if wrong) |
| POST | `/register` | `{ name, mobile, email, password, password_confirmation, terms: true }` | `{ token, user }` |
| POST | `/logout` | – | `{ ok: true }` (deletes the current token) |
| GET | `/me` | – | `{ user }` |
| POST | `/forgot-password` | `{ email }` | `{ message }` (always the same message; a **6-digit code** is emailed, valid 60 minutes) |
| POST | `/reset-password` | `{ email, code, password, password_confirmation }` | `{ message }` (422 on `code` if wrong or expired; 5 tries) |

> There is no website, so forgot password uses a 6-digit code by email instead of a link. If email is not set up on the server, the code is only written in the server log.

> `mobile`: required, 11 digits starting with `09`, must be unique (422 on `mobile` if invalid or already used). Admins have none.

## Profile (students and admins)
| Method | Path | Send | Answer |
|---|---|---|---|
| PUT | `/profile` | `{ name, email, mobile }` | `{ message, user }` |
| PUT | `/profile/password` | `{ current_password, password, password_confirmation }` | `{ message }` |

## Student
| Method | Path | Send | Answer |
|---|---|---|---|
| GET | `/home` | – | `{ user, active_reservation: Reservation\|null, available_count }` |
| GET | `/lockers` | – | `{ lockers: [{ id, number, location, status }] }` (hides `out_of_service`) |
| POST | `/reservations` | `{ locker_id, start_time: "HH:mm", end_time: "HH:mm" }` | `{ message, reservation }` (creates the IN and OUT QR, sends an SMS) |
| GET | `/reservations` | – | `{ reservations: [Reservation] }` (newest first) |
| GET | `/reservations/{id}` | – | `{ reservation }` (404 if not theirs) |
| POST | `/reservations/{id}/cancel` | – | `{ message }` (only when `reserved`) |
| GET | `/qr` | – | `{ reservation, in: QR, out: QR }` or all `null` when there is no active reservation |
| POST | `/qr/out/regenerate` | – | `{ message, out: QR }` (only when `stored`; the old OUT QR stops working) |
| GET | `/reports/lockers` | – | `{ lockers: [{ id, number }] }` |
| POST | `/reports` | `{ locker_id: number\|null, message }` | `{ message }` (min 10 characters) |

The server expires overdue reservations itself every minute, and also when `/home`, `/lockers`, `/reservations` and `/qr` are called.
A student can only see and change their own reservations (404 otherwise).

## Admin (role must be `admin`, otherwise 403)
| Method | Path | Send | Answer |
|---|---|---|---|
| GET | `/admin/dashboard` | – | see below |
| GET | `/admin/lockers` | – | `{ lockers: [{ id, number, location, status, is_physical, current: Reservation+user\|null, history_count }] }` |
| POST | `/admin/lockers` | `{ number, location }` | `{ message, locker }` |
| PUT | `/admin/lockers/{id}` | `{ number, location }` | `{ message, locker }` |
| DELETE | `/admin/lockers/{id}` | – | `{ message }` (refused if physical, in use, or has history) |
| POST | `/admin/lockers/{id}/status` | `{ status: "available"\|"out_of_service" }` | `{ message }` |
| POST | `/admin/lockers/{id}/release` | – | `{ message }` (manual key: ends the reservation and frees the locker) |
| GET | `/admin/reservations?status=&q=` | – | `{ reservations: [Reservation+user] }` (max 100, newest first) |
| GET | `/admin/students?q=` | – | `{ students: [User + is_blocked, total_reservations, completed, no_shows] }` (`q` also searches `mobile`) |
| POST | `/admin/students/{id}/block` | `{ hours }` | `{ message, blocked_until }` (`hours` = number of hours; empty or 0 = until an admin unblocks; students only) |
| POST | `/admin/students/{id}/unblock` | – | `{ message }` (clears `blocked_until` and `no_show_count`) |
| GET | `/admin/reports` | – | `{ reports: [{ id, message, status, created_at, locker: "02"\|null, user: { name, email } }] }` (open first) |
| POST | `/admin/reports/{id}/toggle` | – | `{ message }` (open ⇄ resolved) |
| GET | `/admin/team` | – | `{ admins: [User + is_me] }` |
| POST | `/admin/team` | `{ name, email, password, password_confirmation }` | `{ message }` |
| DELETE | `/admin/team/{id}` | – | `{ message }` (not yourself, keep at least 1 admin) |
| GET | `/admin/export?type=&from=YYYY-MM-DD&to=YYYY-MM-DD` | – | `{ filename, rows, csv }` (type: `daily`, `hours`, `activity`, `reservations`, `students`; `from` and `to` are required dates; 422 if invalid or if `to` is before `from`) |

Setup and testing tools (used by the `/setup` page, not by the app screens):

| Method | Path | Send | Answer |
|---|---|---|---|
| GET | `/admin/status` | – | storage type, SMS driver, whether `LOCKER_KEY` is still the default, last cabinet contact, lockers |
| GET | `/admin/sms-log` | – | `{ sms: [latest messages] }` |
| POST | `/admin/sms-test` | `{ mobile }` | `{ sms }` (sends a test text) |
| POST | `/admin/simulate-scan` | `{ token, coins, locker, dry }` | Scan result (does what the cabinet does, no hardware needed) |

**Dashboard answer**
```json
{ "lockers": { "available": 4, "reserved": 0, "occupied": 1, "out_of_service": 1 },
  "active_reservations": 1, "students": 5, "uses_today": 3, "money_today": 30, "money_total": 295,
  "total_uses": 26, "open_reports": 1, "late": 0,
  "busiest_hours": [{ "hour": 8, "uses": 9 }],
  "recent": [{ "id": 1, "action": "stored", "details": "Helmet stored", "amount": 5,
               "created_at": "...", "user": "Ana Reyes", "admin": null, "locker": "03" }] }
```

---

## Cabinet (ESP32 locker)

These are not used by the app. The cabinet sends the header `X-Locker-Key: {LOCKER_KEY}` (the same secret as the server setting `LOCKER_KEY`). A wrong or missing key gets 401 `Bad locker key.`

| Method | Path | Send | Answer |
|---|---|---|---|
| GET | `/api/locker/status` | – | `{ ok, locker, status, due, server_time, rules }` (also tells the server the cabinet is alive; `due` is what the next person must pay) |
| POST | `/api/locker/scan` | `{ token, coins, locker, dry }` | Scan result |
| POST | `/api/locker/door` | `{ event }` | `{ ok: true }` (logs events such as `forced_open` or `admin_open`) |

**How a scan works**
1. The cabinet sends the scanned QR with `dry: true`. Nothing changes. The server answers `pay` (not enough coins), `store` or `retrieve` (OK to open), or `ok: false` (fake, used or expired QR, wrong locker, or outside opening hours).
2. Only after the door really opened, the cabinet sends the same scan with `dry: false` and the coins it took. The QR is then marked used, the reservation moves to `stored` or `completed`, the money is logged, and the SMS is sent.

So a stuck servo or a door nobody opens never burns a student's QR.

---

## Not included
- `POST /api/locker/extend` from the old design is not implemented.
- There are no `/dev/*` test routes. Use the Cabinet simulator on `{server}/setup` instead.