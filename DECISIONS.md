# Project Technical Decisions — HelmLock

## 1. Real Backend Connection & Secure Token Storage
- **Decision:** Connected the Expo app (`USE_FAKE_API = false`) to the live Node.js + Express backend hosted on Render (`https://helmlock-server.onrender.com`) and persisted login tokens on-device using `expo-secure-store` instead of hard-coding credentials or using unencrypted storage.
- **Reason:** Protects user sessions across app restarts, enforces HTTPS for installed Android APKs, and keeps sensitive server secrets out of the mobile repository.

## 2. Synchronized ESP32 & Server Pricing Rules (`pricing.js` & `lateRules.js`)
- **Decision:** Centralized locker rules (`7:00 AM – 9:00 PM` operating hours, `₱5` drop-off fee, `₱5/hr` retrieval fee, `15-minute` free grace period, `+₱5/hr` late fee, and `₱50` maximum cap / flat overnight fee) and isolated late constants into `src/utils/lateRules.js` with zero imports.
- **Reason:** Ensures mobile quotes match backend and ESP32 coin-acceptor calculations while avoiding circular-import issues across screens and components.

## 3. Shared Reservation Context & Local Notification Reminders
- **Decision:** Shared active reservation state via `ReservationContext` across Home, Reserve, My QR, and History, and used `expo-notifications` (`src/services/reminders.js`) with explicit runtime permission checks.
- **Reason:** Guarantees consistent reservation data across tabs and degrades gracefully if the user denies notification permissions.

## 4. Incremental TypeScript Configuration (`src/types/`)
- **Decision:** Added `tsconfig.json` and `npm run type-check` (`tsc --noEmit`) targeting core domain models, API responses, component props, and navigation parameters (`src/types/models.ts`, `api.ts`, `components.ts`, `navigation.ts`) without rewriting working `.js` screens all at once.
- **Reason:** Introduces static type safety on critical data contracts while avoiding merge conflicts across team branches.

## 5. List Performance Optimization
- **Problem found:** In **Admin → Reservations**, every key typed in the search box re-rendered every visible reservation row, and each completed row worked out its fees again. The list's `renderItem` and separator were new functions on every render, so the rows could never be skipped.
- **Decision:**
  1. `HistoryScreen`: the merged list and the completed count use `useMemo`, so they are only rebuilt when the data or the active reservation changes.
  2. `AdminReservationsScreen`: each row is a memoized `ReservationRow` (`React.memo`), `renderItem`, `keyExtractor` and the separator are stable functions, and `feesFor()` runs once per row instead of twice.
- **Before / after evidence** (300 reservations, 10 rows on screen, typing "juan dela" = 9 keystrokes, measured with React Native Testing Library, 5 runs):

  | | Before | After |
  |---|---|---|
  | Row re-renders while typing (`feesFor()` calls) | **90** | **0** |
  | Average time per keystroke | **8.6–12.1 ms** | **4.4–5.7 ms** |

  `__test__/performance.test.js` keeps this from coming back: it fails if typing re-renders the rows.
- **Reason:** Searching stays smooth on mid-range Android phones, even with a long reservation log.

## 6. Automated Testing Strategy (`jest-expo` + React Native Testing Library)
- **Decision:** Configured `jest-expo` (`@react-native/jest-preset`) and `@testing-library/react-native` (`npm test`) covering three levels:
  1. **Unit functions (`__test__/pricing.test.js`):** Quotes, partial-hour rounding, 15-minute grace period, hourly late fees, `₱50` cap/overnight fee, and opening-hours checks.
  2. **UI component (`__test__/LateNotice.test.js`):** Conditional grace-period countdown warnings vs. late-fee and overnight danger notices.
  3. **Screen flows (`__test__/LoginAndReserve.test.js`):** Empty/invalid login error handling on `LoginScreen` and closed-hours, single-active-reservation, and locker-conflict validation on `ReserveScreen`.
- **Reason:** Verifies core financial rules, reservation constraints, and authentication error handling automatically before building the final APK.

## 7. Secrets Stay Out of the Public Repository (Turn 5)
- **Decision:** The admin master QR is read from `EXPO_PUBLIC_ADMIN_QR` (a local `.env` and an EAS environment variable) instead of being written in `AdminQrScreen.js`. Server keys, the database URL, the locker key and the WiFi password stay on Render and in the locker firmware only.
- **Reason:** The repository is public. Anyone who could read the old code could make the QR and open every locker. Because the old value is still in the Git history, a new value is used in `.env`, EAS and the locker firmware. The remaining risk (the value is inside the APK) is listed in `SECURITY.md`, with the fix of having the server send it only to admins.

## 8. Expired Logins Sign the User Out (Turn 5)
- **Decision:** When a request made while logged in gets `401`, `real.js` calls a handler that `AuthContext` registers, which clears the saved token and returns to the Welcome screen with a "Session expired" message.
- **Reason:** Before, an expired token left the user on screens where every request failed. Only logged-in requests trigger it, so a failed login (`422`) never signs anyone out.

