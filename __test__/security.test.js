// Security tests (Turn 5): expired logins and reminder times
import * as real from '../src/api/real';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { HIGH: 4 },
}));
jest.mock('expo-secure-store', () => ({}));

const { plannedReminders } = require('../src/services/reminders');

function mockFetch(status, body = {}) {
  global.fetch = jest.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
}

describe('Expired login (401)', () => {
  afterEach(() => {
    real.setToken(null);
    real.setOnUnauthorized(null);
  });

  test('signs the user out when a logged-in request gets 401', async () => {
    const onUnauthorized = jest.fn();
    real.setOnUnauthorized(onUnauthorized);
    real.setToken('expired-token');
    mockFetch(401, { message: 'Unauthenticated.' });

    await expect(real.getHome()).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  test('does not sign out when there is no login (for example a failed login)', async () => {
    const onUnauthorized = jest.fn();
    real.setOnUnauthorized(onUnauthorized);
    mockFetch(401, { message: 'Unauthenticated.' });

    await expect(real.getMe()).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  test('sends the login token only in the Authorization header', async () => {
    real.setToken('abc123');
    mockFetch(200, { ok: true });

    await real.getHome();
    const [url, options] = global.fetch.mock.calls[0];
    expect(url).not.toContain('abc123');
    expect(options.headers.Authorization).toBe('Bearer abc123');
  });
});

describe('Reminder times', () => {
  const now = new Date(2026, 11, 17, 9, 30).getTime();
  const reservation = {
    id: 1,
    status: 'reserved',
    locker: { number: '01' },
    arrive_by: new Date(2026, 11, 17, 9, 45).toISOString(),
    end_time: new Date(2026, 11, 17, 12, 30).toISOString(),
  };

  test('a reserved locker gets a store reminder and a pick-up reminder', () => {
    const list = plannedReminders(reservation, now);
    expect(list.map((x) => x.kind)).toEqual(['store', 'pickup']);
    expect(list[0].at.getTime()).toBe(new Date(2026, 11, 17, 9, 40).getTime()); // 5 min before
    expect(list[1].at.getTime()).toBe(new Date(2026, 11, 17, 12, 15).getTime()); // 15 min before
  });

  test('a stored helmet only gets the pick-up reminder', () => {
    const list = plannedReminders({ ...reservation, status: 'stored' }, now);
    expect(list.map((x) => x.kind)).toEqual(['pickup']);
  });

  test('finished reservations and past times get no reminders', () => {
    expect(plannedReminders({ ...reservation, status: 'completed' }, now)).toEqual([]);
    expect(plannedReminders(reservation, new Date(2026, 11, 17, 13, 0).getTime())).toEqual([]);
    expect(plannedReminders(null, now)).toEqual([]);
  });
});
