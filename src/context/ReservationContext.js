// Shared state: the student's ONE active reservation (reserved or stored).
// Home, Reserve, My QR, Reservation and History all read it from here,
// so every screen shows the same locker, times and status.
// It also keeps the phone reminders in step with the reservation.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import * as reminders from '../services/reminders';

const ReservationContext = createContext(null);
const ACTIVE = ['reserved', 'stored'];

export function ReservationProvider({ children }) {
  const { user } = useAuth();
  const isStudent = user?.role === 'student';

  const [active, setActiveState] = useState(null);
  const [remindersOn, setRemindersOn] = useState(false);

  // Only reserved or stored reservations count as "active"
  const setActive = useCallback((r) => setActiveState(r && ACTIVE.includes(r.status) ? r : null), []);

  // Use when a screen loads one reservation by id: update it if it's the active one,
  // or clear it if it just ended (cancelled, completed, expired)
  const updateFromReservation = useCallback((r) => {
    if (!r) return;
    setActiveState((prev) => {
      if (ACTIVE.includes(r.status)) return r;
      return prev?.id === r.id ? null : prev;
    });
  }, []);

  // Logged in or out: load this student's reminder choice, or clear everything
  useEffect(() => {
    let cancelled = false;
    setActiveState(null);
    if (!isStudent) {
      setRemindersOn(false);
      return undefined;
    }
    reminders.loadChoice(user.id).then((on) => {
      if (!cancelled) setRemindersOn(on);
    });
    return () => {
      cancelled = true;
    };
  }, [user?.id, isStudent]);

  // Keep the phone's reminders the same as the active reservation
  useEffect(() => {
    reminders.sync(remindersOn ? active : null);
  }, [remindersOn, active?.id, active?.status, active?.arrive_by, active?.end_time]);

  // Turn reminders on: asks permission only now, when the student wants them.
  // Returns the permission state so the screen can explain a "no".
  const turnRemindersOn = useCallback(async () => {
    let state = await reminders.permissionState();
    if (state === 'ask' || state === 'denied') state = await reminders.askPermission();
    if (state !== 'granted') return state;
    await reminders.saveChoice(user.id, true);
    setRemindersOn(true);
    await reminders.sync(active, { force: true });
    return 'granted';
  }, [user?.id, active]);

  const turnRemindersOff = useCallback(async () => {
    await reminders.saveChoice(user.id, false);
    setRemindersOn(false);
    await reminders.sync(null, { force: true });
  }, [user?.id]);

  return (
    <ReservationContext.Provider value={{ active, setActive, updateFromReservation, remindersOn, turnRemindersOn, turnRemindersOff }}>
      {children}
    </ReservationContext.Provider>
  );
}

export function useReservation() {
  return useContext(ReservationContext);
}
