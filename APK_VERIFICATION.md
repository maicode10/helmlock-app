# APK Verification (Turn 6)

**Checked by:** Danica & Eric  **Date:** ____________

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
| Commit on `main` that was built (`git log -1 --oneline`) | |
| EAS build link | |
| App version shown on the EAS page | |

## 2. Install

- [ ] Uninstall the old HelmLock from the phone first (fresh install, no old data or permissions)
- [ ] Install the new APK from the EAS link
- Phone model / Android version: ____________

## 3. Name, icon and splash

- [ ] The home screen shows the name **HelmLock**
- [ ] The **HelmLock** icon (red) shows, not the Expo icon
- [ ] Opening the app shows the **HelmLock logo splash** on black, then the Welcome screen

## 4. Student

- [ ] Wrong password shows an error
- [ ] Sign up: empty or wrong fields show messages, then the account is created
- [ ] Home loads (loading spinner, then no reservation)
- [ ] History is empty for a new student
- [ ] Reserve a locker → Reservation screen
- [ ] **Remind me** → Allow → shows the reminder times
- [ ] Home, My QR and History show the same locker, time and status
- [ ] My QR shows the IN QR
- [ ] The "Store your helmet soon" reminder arrives (about 10 minutes after reserving "Now")
- [ ] Turn off HelmLock notifications in phone Settings → the app shows the warning and **Open Settings**
- [ ] Airplane mode → error with Retry → back online → Retry works
- [ ] Close the app fully and reopen → still logged in, reservation still there
- [ ] Back button works on every screen (app button and phone button)
- [ ] Log out → Welcome screen

## 5. Admin

- [ ] Log in as admin → Overview, See all activity
- [ ] Reservations shows the student's reservation from step 4
- [ ] Lockers: open and edit a locker
- [ ] Students: block, then unblock the demo student
- [ ] Export with custom dates
- [ ] Admin QR shows the QR (not "Admin QR not set up")
- [ ] Back button works on every admin screen
- [ ] Log out

## 6. Bugs found

| # | Screen | What happened | Fixed in (PR / commit) | Checked again |
|---|---|---|---|---|
| 1 | | | | |

If a bug is fixed, merge the fix to `main`, build a new APK, and check that step again.

## 7. Final check

- [ ] The APK was built from the latest commit on `main` (same commit as in step 1)
- [ ] `npm test` and `npm run type-check` pass on that commit
- [ ] This APK is the one used in the demo video
