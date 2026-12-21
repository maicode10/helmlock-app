// HelmLock security check (Turn 5): tests the LIVE server's access rules.
//
// Run it from the project folder (Node 18 or newer):
//   node scripts/security-check.mjs STUDENT_A_EMAIL STUDENT_A_PASSWORD STUDENT_B_EMAIL STUDENT_B_PASSWORD
//
// Use two DEMO student accounts, never real ones. Student A needs at least one reservation
// in History (make one in the app and cancel it, that's enough).
// This script only READS data. It never reserves, cancels or changes anything.

const API_URL = process.env.API_URL || 'https://helmlock-server.onrender.com';
const [emailA, passA, emailB, passB] = process.argv.slice(2);

if (!emailA || !passA || !emailB || !passB) {
  console.log('Usage: node scripts/security-check.mjs STUDENT_A_EMAIL STUDENT_A_PASSWORD STUDENT_B_EMAIL STUDENT_B_PASSWORD');
  process.exit(1);
}

async function call(method, path, { token, body, headers = {} } = {}) {
  const res = await fetch(API_URL + path, {
    method,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(70000), // the free server can take up to a minute to wake up
  });
  let data = {};
  try {
    data = await res.json();
  } catch (e) {
    // not JSON
  }
  return { status: res.status, data };
}

const results = [];
function check(name, ok, detail) {
  results.push({ ok, name, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${detail})`);
}

async function login(email, password) {
  const res = await call('POST', '/api/login', { body: { email, password } });
  if (res.status !== 200 || !res.data.token) {
    console.log(`Could not log in as ${email}: ${res.status} ${res.data.message || ''}`);
    process.exit(1);
  }
  return res.data.token;
}

console.log(`Checking ${API_URL} (the first request can take a minute if the server is asleep)\n`);
await call('GET', '/up');

// 1. Not logged in
let r = await call('GET', '/api/home');
check('No login cannot open student data', r.status === 401, `GET /api/home -> ${r.status}, expected 401`);

// 2. Fake token
r = await call('GET', '/api/me', { token: 'not-a-real-token' });
check('A fake login token is rejected', r.status === 401, `GET /api/me -> ${r.status}, expected 401`);

// 3. Wrong password
r = await call('POST', '/api/login', { body: { email: emailA, password: passA + '-wrong' } });
check('A wrong password does not log in', r.status !== 200 && !r.data.token, `POST /api/login -> ${r.status}, expected 422`);

const tokenA = await login(emailA, passA);
const tokenB = await login(emailB, passB);

// 4. Students can't use admin features
r = await call('GET', '/api/admin/dashboard', { token: tokenA });
check('A student cannot open the admin dashboard', r.status === 403, `GET /api/admin/dashboard -> ${r.status}, expected 403`);
r = await call('GET', '/api/admin/students', { token: tokenA });
check('A student cannot list students', r.status === 403, `GET /api/admin/students -> ${r.status}, expected 403`);
r = await call('GET', '/api/admin/export', { token: tokenA });
check('A student cannot export reports', r.status === 403, `GET /api/admin/export -> ${r.status}, expected 403`);

// 5. A student can't see another student's reservation
const historyA = await call('GET', '/api/reservations', { token: tokenA });
const reservationA = (historyA.data.reservations || [])[0];
if (!reservationA) {
  check("Student B cannot open Student A's reservation", false, 'Student A has no reservation in History. Make one in the app first, then run again');
} else {
  r = await call('GET', `/api/reservations/${reservationA.id}`, { token: tokenB });
  check("Student B cannot open Student A's reservation", r.status === 404 || r.status === 403, `GET /api/reservations/${reservationA.id} as B -> ${r.status}, expected 404`);
  const historyB = await call('GET', '/api/reservations', { token: tokenB });
  const leaked = (historyB.data.reservations || []).some((x) => x.id === reservationA.id);
  check("Student A's reservation is not in Student B's History", !leaked, leaked ? 'found in B history' : 'not found in B history');
}

// 6. The locker endpoints need the locker key
r = await call('POST', '/api/locker/scan', { body: { token: '0'.repeat(64), coins: 0, locker: '01', dry: true } });
check('The locker scan needs the locker key', r.status === 401, `POST /api/locker/scan with no key -> ${r.status}, expected 401`);
r = await call('POST', '/api/locker/scan', { body: { token: '0'.repeat(64), coins: 0, locker: '01', dry: true }, headers: { 'X-Locker-Key': 'wrong-key' } });
check('A wrong locker key is rejected', r.status === 401, `POST /api/locker/scan with a wrong key -> ${r.status}, expected 401`);

const failed = results.filter((x) => !x.ok).length;
console.log(`\n${results.length - failed} of ${results.length} checks passed.`);
process.exit(failed ? 1 : 0);
