# HelmLock — Smart Helmet Locker Reservation App

HelmLock is a React Native (Expo) mobile application that allows students to reserve helmet lockers, generate QR codes for locker access, track active/past reservations and fees, and enables administrators to monitor lockers and manage reservations.

## Tech Stack
- **Mobile Framework:** React Native (Expo)
- **Language:** JavaScript & TypeScript
- **Navigation:** React Navigation
- **Backend / Database:** Node.js + Express server on Render, Neon PostgreSQL database (`helmlock-server`, see `API_CONTRACT.md`)
- **Device feature:** Local notifications (`expo-notifications`) for store and pick-up reminders
- **Hardware:** ESP32 smart locker (QR scanner, ₱5 coin slot, servo lock) that talks to the same server
- **Testing:** Jest (`jest-expo`) & React Native Testing Library
- **Build Tool:** Expo Application Services (EAS Build)

## Screenshots
| Welcome | Log In | Sign Up | Home |
| :---: | :---: | :---: | :---: |
| ![Welcome](./assets/screenshots/welcome.png) | ![Log In](./assets/screenshots/login.png) | ![Sign Up](./assets/screenshots/signup.png) | ![Home](./assets/screenshots/home.png) |

| Reserve | My QR | Remind me (notifications) | History |
| :---: | :---: | :---: | :---: |
| ![Reserve](./assets/screenshots/reserve.png) | ![My QR](./assets/screenshots/qr.png) | ![Remind me](./assets/screenshots/remind.png) | ![History](./assets/screenshots/history.png) |

| Admin Overview | Admin Lockers | Admin Export | Admin QR |
| :---: | :---: | :---: | :---: |
| ![Admin Overview](./assets/screenshots/admin-overview.png) | ![Admin Lockers](./assets/screenshots/admin-lockers.png) | ![Admin Export](./assets/screenshots/admin-export.png) | ![Admin QR](./assets/screenshots/admin-qr.png) |

*Taken from the final APK on an Android phone. Screens with students' real names, emails or phone numbers are left out on purpose.*

## Setup & Installation
1. **Clone the repository**
   ```bash
   git clone https://github.com/maicode10/helmlock-app.git
   cd helmlock-app
   ```
2. **Install dependencies**
   ```bash
   npm install
   ```
3. **Configure environment variables**
   - Copy `.env.example` to `.env` and set `EXPO_PUBLIC_ADMIN_QR` (ask the team leader; never commit `.env`). See `SECURITY.md`.
   - The server address is in `src/config.js` (`API_URL`).
4. **Run the app**
   ```bash
   npx expo start
   ```
   **Demo accounts:** ask the team for the demo student and admin accounts. Don't put real passwords in this file.
5. **Run Type-Check & Automated Tests**
   ```bash
   npm run type-check
   npm test
   ```
6. **Check the live server's security rules** (two demo student accounts)
   ```bash
   node scripts/security-check.mjs STUDENT_A_EMAIL STUDENT_A_PASSWORD STUDENT_B_EMAIL STUDENT_B_PASSWORD
   ```
7. **Build the APK**
   ```bash
   eas build -p android --profile preview
   ```

---

## Functionality Log (Demo Video Timestamps)
*(Fill in the times after the final video is edited. Format: minutes:seconds.)*

| Functionality | Shown at | Presented by |
| :--- | :---: | :--- |
| Introduction: team, app and problem | 00:00 | All members |
| Clean start: app icon & splash screen (installed APK) | __:__ | Juvelyn |
| Log in with a wrong password (error message) | __:__ | Juvelyn |
| Sign up & form validation | __:__ | Juvelyn |
| Pricing & locker rules | __:__ | Juvelyn |
| Data saved to the backend (close & reopen) | __:__ | Juvelyn |
| Error state & retry (airplane mode) | __:__ | Juvelyn |
| Home & loading state | __:__ | Maira |
| History empty state | __:__ | Maira |
| Reserve a locker | __:__ | Maira |
| Device feature: notifications, permission allowed | __:__ | Maira |
| Shared state across Home, My QR & History | __:__ | Maira |
| Navigation & going back | __:__ | Maira |
| Reminder notification arrives | __:__ | Maira |
| Device feature: notifications, permission denied | __:__ | Maira |
| Log out | __:__ | Maira |
| Smart locker demo: ₱5 coins, IN QR store, OUT QR retrieve | __:__ | Maira |
| Admin overview & recent activity | __:__ | Eric |
| Admin reservations (data shared through the backend) | __:__ | Eric |
| Admin lockers & students (block / unblock) | __:__ | Eric |
| Admin export & master QR | __:__ | Eric |
| TypeScript type check | __:__ | Eric |
| Performance before & after | __:__ | Eric |
| Automated tests | __:__ | Danica |
| EAS build page | __:__ | Danica |
| GitHub commits & contributors | __:__ | Danica |
| README & DECISIONS.md | __:__ | Danica |
| Limitations & closing | __:__ | Danica |

---

## Task Records & Team Contribution Report

| Member | GitHub | Turn & tasks | What they delivered | Branch / PR |
| :--- | :--- | :--- | :--- | :--- |
| **Juvelyn Virtudes** | `juvycodes` | Turn 1: Tasks 1 & 2 (+ first APK) | Real server connection, backend login and reservation checks, pricing rules (15-min grace, ₱5/late hour, ₱50 cap, 7 AM–9 PM), block-student API, rewritten `API_CONTRACT.md`, first EAS APK | `juvelyn-backend` → PR #1 |
| **Maira Lorraine Domaog** | `maicode10` / Maira Lorraine Domaog | Turn 2: Tasks 6 & 9 | Notification reminders (device feature) with permission allowed/denied handling, shared `ReservationContext` for Home, Reserve, My QR & History, navigation/back/logout check, removed unused screen | `ui-navigation` → PR #2 |
| **Eric John Elcamel** | Eric John Elcamel | Turn 3: Tasks 4 & 10 | TypeScript setup, core types and `type-check` script, list performance optimization with before/after evidence | `feat/eric-typescript-performance` → PR #3 |
| **Danica Almonia** | `Danica-1011` | Turn 4: Tasks 3 & 8 | `jest-expo` + React Native Testing Library tests and `npm test`, `DECISIONS.md`, README, task records, functionality log | `turn4-danica-testing-docs` → PR #4 |
| **All members** | — | Turn 5: Tasks 7 & 11 | Security review (`SECURITY.md`), admin QR moved out of the code, auto log-out on expired login, server access checks (`scripts/security-check.mjs`), repo clean-up | `turn5-6-security-apk` → PR #5 |
| **Maira Lorraine Domaog** | `maicode10` / Maira Lorraine Domaog | Turn 6: Task 5 | Final APK rebuilt with EAS from the final `main` and checked on a phone (`APK_VERIFICATION.md`), performance before/after evidence, README screenshots, video timestamps | PR #6 (performance) + commits on `main` |