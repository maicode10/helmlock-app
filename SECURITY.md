# HelmLock Security Review (Turn 5)

Review of the app code on `main` after Turns 1–4 were merged, plus the checks the team runs against the live server.

## Results

| # | What we checked | Result | What we did |
|---|---|---|---|
| 1 | Secrets written in the code | ⚠️ **Found one** | The admin master QR (it opens any locker) was written in `AdminQrScreen.js`, and this repository is public. It now comes from `EXPO_PUBLIC_ADMIN_QR` in a `.env` file that is never committed, and from an EAS environment variable for the APK. **The old value is still in the Git history, so a NEW value must be used in `.env`, in EAS and in the locker firmware** (see below). |
| 2 | Other secrets (server keys, database URL, locker key, WiFi password) | ✅ Not in the repo | They live only on the server (Render environment) and in the locker firmware, which is not committed. We searched the whole Git history for them. |
| 3 | Login token storage | ✅ Safe | Saved with `expo-secure-store` (encrypted on the phone), sent only in the `Authorization` header, only over HTTPS. |
| 4 | Expired or invalid login | ⚠️ **Fixed** | Before, the app stayed on the screen and every request failed. Now any `401` from a logged-in request signs the user out and shows "Session expired". A wrong password is a `422`, so it doesn't trigger this. Tested in `__test__/security.test.js`. |
| 5 | Admin features protected | 🔲 Run the check | Admin screens only exist in the admin navigator (`RootNavigator.js`), shown only when the server says `role: "admin"`. The real protection is the server: admin routes must answer `403` to students. Confirm with `scripts/security-check.mjs`, then change this row to ✅. |
| 6 | A student can't see another student's reservation | 🔲 Run the check | The app only asks for the logged-in student's data, but the real rule is on the server: it must return `404` for someone else's reservation. Confirm with `scripts/security-check.mjs`, then change this row to ✅. |
| 7 | Locker endpoints | 🔲 Run the check | `/api/locker/*` must need the `X-Locker-Key` header (missing or wrong key → `401`). Confirm with `scripts/security-check.mjs`, then change this row to ✅. |
| 8 | Input validation | ✅ Pass | Forms limit length (`maxLength`), and the server validates everything again and returns `422` field errors, which the app shows under each field (Sign up, Log in, Reserve, Report, Profile, Admin forms). |
| 9 | Demo passwords in `src/api/fake.js` | ✅ OK | Only for the offline practice backend (`USE_FAKE_API = true`). The APK uses the real server (`USE_FAKE_API = false`). They are not real accounts. |
| 10 | HTTPS | ✅ Pass | `API_URL` is `https://`. Installed APKs block plain `http`. |
| 11 | Admin QR left on screen | ✅ Pass | It is hidden by default and hides itself after 60 seconds. |
| 12 | Repository clean-up | ✅ Done | `.env` and editor folders (`.idea/`) are in `.gitignore`. Removed the leftover `ADD_TO_API.txt`. Synced `package-lock.json` (it was out of date, which makes `npm ci` and EAS builds fail). |

## Known limitations

- **An `EXPO_PUBLIC_` value is still inside the APK.** Someone who unpacks the APK could find the admin QR. The stronger fix is for the server to send the admin QR only to logged-in admins. This is listed as a next step.
- **The locker firmware skips the HTTPS certificate check** (`setInsecure()`). This is fine for a campus demo, but a real deployment should pin the server certificate.
- **The locker key should be a long random value**, not words someone could guess. Change it on Render (`LOCKER_KEY`) and in the firmware at the same time.

## How to set up the admin QR

1. **On your laptop:** copy `.env.example` to `.env` and set `EXPO_PUBLIC_ADMIN_QR` to the value from the team leader. Restart with `npx expo start -c`.
2. **For the APK:** save the same value in EAS once:
   ```bash
   eas env:create --name EXPO_PUBLIC_ADMIN_QR --value "THE_VALUE" --environment preview --visibility sensitive
   ```
   The `preview` build profile in `eas.json` uses that environment.
3. **In the locker:** `ADMIN_QR` in `helmlock_locker.ino` must be exactly the same value. Upload the firmware again after changing it.

Never post the value in GitHub, group chats, screenshots or the demo video.

## How to run the server checks

Use two **demo** student accounts. Student A needs at least one reservation in History (make one and cancel it).

```bash
node scripts/security-check.mjs STUDENT_A_EMAIL STUDENT_A_PASSWORD STUDENT_B_EMAIL STUDENT_B_PASSWORD
```

It checks: no login → `401`, fake token → `401`, wrong password fails, student on admin routes → `403`, Student B opening Student A's reservation → `404`, and locker endpoints without the right key → `401`. It only reads data and never changes anything.

## Git rules the team follows

- Every member commits their own work with their own GitHub account (`git config user.name` / `user.email`).
- Every major task has its own branch and is merged through a pull request (#1 `juvelyn-backend`, #2 `ui-navigation`, #3 `feat/eric-typescript-performance`, #4 `turn4-danica-testing-docs`).
- Commit messages say what changed, for example `Add pick-up and store reminders with notification permission handling`.
- Pull before pushing. Never commit `.env`, keys, passwords or the firmware file.
