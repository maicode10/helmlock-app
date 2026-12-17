# HelmLock — Smart Helmet Locker Reservation App

HelmLock is a React Native (Expo) mobile application that allows students to reserve helmet lockers, generate QR codes for locker access, track active/past reservations and fees, and enables administrators to monitor lockers and manage reservations.

## Tech Stack
- **Mobile Framework:** React Native (Expo)
- **Language:** JavaScript & TypeScript
- **Navigation:** React Navigation
- **Backend / Database:** [Insert Supabase / Firebase / Node + PostgreSQL used in Turn 1]
- **Testing:** Jest (`jest-expo`) & React Native Testing Library
- **Build Tool:** Expo Application Services (EAS Build)

## Screenshots
| Login | Home & Reserve | My QR | History & Admin |
| :---: | :---: | :---: | :---: |
| ![Login](./assets/screenshots/login.png) | ![Reserve](./assets/screenshots/reserve.png) | ![QR](./assets/screenshots/qr.png) | ![History](./assets/screenshots/history.png) |

*(Add actual screenshots into `assets/screenshots/` or update paths before final submission.)*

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
   - Copy `.env.example` to `.env` and fill in the required backend URL/keys (never commit `.env`).
4. **Run the app**
   ```bash
   npx expo start
   ```
5. **Run Type-Check & Automated Tests**
   ```bash
   npm run type-check
   npm test
   ```

---

## Functionality Log (Demo Video Timestamps)
*(Timestamps to be finalized after Turn 6 APK verification & demo recording)*

| Feature / Requirement | Status | Demo Video Timestamp |
| :--- | :---: | :---: |
| Student & Admin Login (plus invalid login error handling) | Verified | `TBD (00:00)` |
| Create Reservation & Validation (opening hours / slot check) | Verified | `TBD (00:00)` |
| Pricing Rules (grace period, late fee, overnight fee, fee cap) | Verified | `TBD (00:00)` |
| Persistence (closing & reopening app retains reservation) | Verified | `TBD (00:00)` |
| Device Feature & Permission Denied Handling | Verified | `TBD (00:00)` |
| Consistent Data Across Home, Reserve, My QR, and History | Verified | `TBD (00:00)` |
| Admin Features & Access Protection | Verified | `TBD (00:00)` |
| Navigation, Back Button & Logout Behavior | Verified | `TBD (00:00)` |

---

## Task Records & Team Contribution Report

| Member | Assigned Turn & Tasks | Key Deliverables Completed | Branch / PR |
| :--- | :--- | :--- | :--- |
| **Juvelyn** | Turn 1: Tasks 1, 2 & Initial EAS APK | Backend & DB verification, pricing rules alignment, session/auth testing, `API_CONTRACT.md` | `main` / Turn 1 branch |
| **[Turn 2 Member Name]** | Turn 2: Tasks 6 & 9 | Device feature & permission handling, screen data consistency (Home/Reserve/QR/History), navigation & logout fixes | Turn 2 branch |
| **Eric** | Turn 3: Tasks 4 & 10 (+ Turn 6 APK) | TypeScript config & core types (`type-check`), list performance optimization with before/after evidence | Turn 3 branch |
| **Danica** | Turn 4: Tasks 3 & 8 (+ Turn 6 Docs) | Jest + RNTL test suite (`npm test`), `DECISIONS.md`, `README.md`, task records & functionality log | `turn4-danica-testing-docs` |
| **All Members** | Turn 5: Tasks 7 & 11 | Security & credential audit, role/ownership isolation check, branch-based GitHub contributions & reviews | Individual branches |