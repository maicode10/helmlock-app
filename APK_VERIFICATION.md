# APK Verification (Turn 6)

**Checked by:** Maira Lorraine Domaog  **Date:** December 21, 2026

## 1. Build the APK from the final `main`

The old APK can't be used: after it was built, the app got notifications, a splash screen, the admin QR change and the session fix. Those need a new build.

```bash
git checkout main
git pull origin main
npm install
npm test
npm run type-check
eas build -p android --profile preview
```

Before the first build, make sure the admin QR is saved in EAS (see `SECURITY.md`, step 2).

| Item | Value |
|---|---|
| Commit on `main` that was built (`git log -1 --oneline`) | `99ad784` |
| EAS build link | https://expo.dev/accounts/rraineaira/projects/helmlock/builds/fa1e1036-e1ae-4d12-8ade-8905cd0bdc2c |
| App version shown on the EAS page | 1.0.0 |

## 2. Install

- [x] Uninstall the old HelmLock from the phone first (fresh install, no old data or permissions)
- [x] Install the new APK from the EAS link
- Phone model / Android version: Samsung Galaxy A15

## 3. Name, icon and splash

- [x] The home screen shows the name **HelmLock**
- [x] The **HelmLock** icon (red) shows, not the Expo icon
- [x] Opening the app shows the **HelmLock logo splash** on black, then the Welcome screen

## 4. Student

- [x] Wrong password shows an error
- [x] Sign up: empty or wrong fields show messages, then the account is created
- [x] Home loads (loading spinner, then no reservation)
- [x] History is empty for a new student
- [x] Reserve a locker → Reservation screen
- [x] **Remind me** → Allow → shows the reminder times
- [x] Home, My QR and History show the same locker, time and status
- [x] My QR shows the IN QR
- [x] The "Store your helmet soon" reminder arrives (about 10 minutes after reserving "Now")
- [x] Turn off HelmLock notifications in phone Settings → the app shows the warning and **Open Settings**
- [x] Airplane mode → error with Retry → back online → Retry works
- [x] Close the app fully and reopen → still logged in, reservation still there
- [x] Back button works on every screen (app button and phone button)
- [x] Log out → Welcome screen

## 5. Admin

- [x] Log in as admin → Overview, See all activity
- [x] Reservations shows the student's reservation from step 4
- [x] Lockers: open and edit a locker
- [x] Students: block, then unblock the demo student
- [x] Export with custom dates
- [x] Admin QR shows the QR (not "Admin QR not set up")
- [x] Back button works on every admin screen
- [x] Log out

## 6. Bugs found

| # | Screen / Area | What happened | Fixed in (PR / commit) | Checked again |
|---|---|---|---|---|
| 1 | Build (EAS) | `package-lock.json` was out of sync with `package.json`, so `npm ci` failed, which also makes EAS builds fail | PR #5 (`858af76`) | ✅ `npm ci` and the EAS build work |
| 2 | Splash screen | The app showed the default Expo splash instead of the HelmLock logo | PR #5 (`858af76`) | ✅ HelmLock logo splash shows |
| 3 | Admin QR (security) | The admin master QR was written in the public code, so anyone on GitHub could open every locker | PR #5 (`858af76`), moved to `.env` / EAS and changed to a new value | ✅ Admin QR shows in the app |
| 4 | Expired login | An expired login left the user on screens where every request failed | PR #5 (`858af76`), now logs out automatically with "Session expired" | ✅ Covered by `__test__/security.test.js` |
| 5 | Admin → Reservations | Typing in the search box re-rendered every row (90 re-renders for one word) | PR #6 (`3fdd9de`) | ✅ 0 re-renders, `__test__/performance.test.js` |
| 6 | APK | The first new APK was built before PR #6 was merged, so it didn't match the final code | Rebuilt from `99ad784` | ✅ This APK matches `main` |

If a bug is fixed, merge the fix to `main`, build a new APK, and check that step again.

## 7. Final check

- [x] The APK was built from the latest commit on `main` (same commit as in step 1)
- [x] `npm test` and `npm run type-check` pass on that commit
- [x] This APK is the one used in the demo video
