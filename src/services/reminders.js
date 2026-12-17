// Phone reminders (device feature: local notifications).
// Two reminders for the student's active reservation:
//   1. "Store your helmet soon"  -> 5 minutes before the IN QR window ends (arrive_by)
//   2. "Pick up your helmet soon" -> 15 minutes before the retrieve-by time (end_time)
// The reminders are made on the phone itself, so no server or database change is needed.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { formatTime } from '../utils/format';
import { colors } from '../theme';

const CHANNEL_ID = 'reminders';
const STORE_BEFORE_MIN = 5;
const PICKUP_BEFORE_MIN = 15;
const MIN = 60 * 1000;

const supported = Platform.OS !== 'web';

// Show the reminder as a banner even when the app is open
if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

// Android needs a channel before it can show notifications (and before asking permission on Android 13+)
async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Locker reminders',
    importance: Notifications.AndroidImportance.HIGH,
    lightColor: colors.brand,
  });
}

// ---------------------------------------------------------------------------
// Permission
// 'granted'  = allowed
// 'ask'      = not asked yet, we can show the system pop-up
// 'denied'   = the student said no (Android can still ask again)
// 'blocked'  = said no and the phone won't ask again: only Settings can turn it on
// 'unsupported' = web
// ---------------------------------------------------------------------------
function toState(p, askedNow = false) {
  if (p.granted) return 'granted';
  if (!p.canAskAgain) return 'blocked';
  return askedNow ? 'denied' : p.status === 'undetermined' ? 'ask' : 'denied';
}

export async function permissionState() {
  if (!supported) return 'unsupported';
  try {
    return toState(await Notifications.getPermissionsAsync());
  } catch (e) {
    return 'unsupported';
  }
}

// Shows the system pop-up. Call this only when the student turns reminders on.
export async function askPermission() {
  if (!supported) return 'unsupported';
  try {
    await ensureChannel();
    return toState(await Notifications.requestPermissionsAsync(), true);
  } catch (e) {
    return 'unsupported';
  }
}

// ---------------------------------------------------------------------------
// The student's choice (on/off), remembered on this phone for each account
// ---------------------------------------------------------------------------
const prefKey = (userId) => `helmlock_reminders_${userId}`;

export async function loadChoice(userId) {
  try {
    return (await SecureStore.getItemAsync(prefKey(userId))) === 'on';
  } catch (e) {
    return false;
  }
}

export async function saveChoice(userId, on) {
  try {
    await SecureStore.setItemAsync(prefKey(userId), on ? 'on' : 'off');
  } catch (e) {
    // Not saved (for example on web). Reminders still work until the app closes.
  }
}

// ---------------------------------------------------------------------------
// Which reminders a reservation gets (only the ones still in the future)
// ---------------------------------------------------------------------------
export function plannedReminders(r, now = Date.now()) {
  if (!r) return [];
  const list = [];
  const locker = r.locker?.number ?? '';

  if (r.status === 'reserved' && r.arrive_by) {
    const due = new Date(r.arrive_by).getTime();
    list.push({
      kind: 'store',
      label: 'Store reminder',
      at: new Date(due - STORE_BEFORE_MIN * MIN),
      title: 'Store your helmet soon',
      body: `Locker ${locker}: store your helmet before ${formatTime(r.arrive_by)}, or your reservation expires.`,
    });
  }

  if (['reserved', 'stored'].includes(r.status) && r.end_time) {
    const due = new Date(r.end_time).getTime();
    list.push({
      kind: 'pickup',
      label: 'Pick-up reminder',
      at: new Date(due - PICKUP_BEFORE_MIN * MIN),
      title: 'Pick up your helmet soon',
      body: `Locker ${locker}: retrieve by ${formatTime(r.end_time)} to avoid a late fee.`,
    });
  }

  return list.filter((x) => x.at.getTime() > now + 5000);
}

// ---------------------------------------------------------------------------
// Keep the phone's scheduled reminders the same as the active reservation.
// Pass null to remove them (no reservation, reminders off, or logged out).
// ---------------------------------------------------------------------------
let lastKey = null;

export async function sync(r, { force = false } = {}) {
  if (!supported) return;
  const key = r ? `${r.id}|${r.status}|${r.arrive_by}|${r.end_time}` : 'none';
  if (key === lastKey && !force) return; // nothing changed
  lastKey = key;

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!r) return;
    if ((await permissionState()) !== 'granted') return;
    await ensureChannel();

    for (const item of plannedReminders(r)) {
      await Notifications.scheduleNotificationAsync({
        content: { title: item.title, body: item.body, data: { reservationId: r.id, kind: item.kind } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: item.at, channelId: CHANNEL_ID },
      });
    }
  } catch (e) {
    lastKey = null; // try again next time
  }
}
