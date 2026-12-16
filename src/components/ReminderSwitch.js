// "Remind me" switch for the active reservation (device feature: notifications).
// Permission is asked only when the student turns it on. If they say no,
// the card explains it and offers a button to open the phone's Settings.
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, StyleSheet, Switch, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from './Card';
import Button from './Button';
import Notice from './Notice';
import { useReservation } from '../context/ReservationContext';
import { permissionState, plannedReminders } from '../services/reminders';
import { formatTime } from '../utils/format';
import { colors } from '../theme';

const MESSAGES = {
  denied: "You didn't allow notifications, so HelmLock can't remind you. Turn the switch on to try again, or allow them in Settings.",
  blocked: 'Notifications are turned off for HelmLock. To get reminders, allow notifications in your phone Settings.',
  unsupported: 'Reminders work only in the phone app.',
};

export default function ReminderSwitch({ style }) {
  const { active, remindersOn, turnRemindersOn, turnRemindersOff } = useReservation();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null); // denied | blocked | unsupported

  // Check again when the screen opens and when the student comes back from Settings
  const check = useCallback(async () => {
    const state = await permissionState();
    if (state === 'granted') setProblem(null);
    else if (remindersOn) setProblem(state === 'ask' ? 'denied' : state); // was on, but notifications were turned off in Settings
  }, [remindersOn]);

  useFocusEffect(
    useCallback(() => {
      check();
    }, [check])
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') check();
    });
    return () => sub.remove();
  }, [check]);

  async function toggle(value) {
    setBusy(true);
    if (value) {
      const state = await turnRemindersOn();
      setProblem(state === 'granted' ? null : state);
    } else {
      await turnRemindersOff();
      setProblem(null);
    }
    setBusy(false);
  }

  if (!active) return null;

  const on = remindersOn && !problem;
  const upcoming = plannedReminders(active);
  const summary = upcoming.length ? upcoming.map((x) => `${x.label} at ${formatTime(x.at)}`).join('\n') : 'No more reminders for this reservation.';

  return (
    <Card style={[styles.card, style]}>
      <View style={styles.row}>
        <View style={[styles.icon, on && styles.iconOn]}>
          <Ionicons name={on ? 'notifications' : 'notifications-outline'} size={20} color={on ? colors.text : colors.brandText} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.title}>Remind me</Text>
          <Text style={styles.text}>{on ? summary : 'Get a phone reminder before your store and pick-up times.'}</Text>
        </View>
        <Switch
          value={on}
          onValueChange={toggle}
          disabled={busy}
          trackColor={{ false: colors.surface2, true: colors.brand }}
          thumbColor={colors.text}
          accessibilityLabel="Remind me before my store and pick-up times"
        />
      </View>

      {problem ? (
        <>
          <Notice kind="warning" style={styles.gap}>
            {MESSAGES[problem]}
          </Notice>
          {problem !== 'unsupported' ? <Button title="Open Settings" icon="settings-outline" variant="secondary" onPress={() => Linking.openSettings()} style={styles.gap} /> : null}
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface2 },
  iconOn: { backgroundColor: colors.brand },
  flex: { flex: 1 },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  text: { marginTop: 2, fontSize: 12, lineHeight: 17, color: colors.muted },
  gap: { marginTop: 12 },
});
