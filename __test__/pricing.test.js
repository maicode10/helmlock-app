import {
  reservedHours,
  lateHours,
  isOvernight,
  lateFeeFor,
  isOpenNow,
  quote,
  feesFor,
  graceLeft,
} from '../src/utils/pricing';
import { RULES } from '../src/config';
import { LATE } from '../src/utils/lateRules';

describe('HelmLock Pricing & Opening Hours Rules', () => {
  test('quote calculates ₱5 drop-off plus ₱5 per reserved hour', () => {
    expect(quote(1)).toEqual({ dropOff: 5, retrieval: 5, total: 10 });
    expect(quote(3)).toEqual({ dropOff: 5, retrieval: 15, total: 20 });
  });

  test('reservedHours rounds partial hours up with a 1-hour minimum', () => {
    const start = new Date(2026, 11, 17, 9, 0, 0);
    const endPartial = new Date(2026, 11, 17, 10, 10, 0); // 1 hr 10 min -> 2 hrs
    expect(reservedHours(start, start)).toBe(1);
    expect(reservedHours(start, endPartial)).toBe(2);
  });

  test('grace period: up to 15 minutes late has 0 late fee and tracks remaining grace minutes', () => {
    const end = new Date(2026, 11, 17, 12, 0, 0);
    const tenMinLate = new Date(2026, 11, 17, 12, 10, 0);
    const fifteenMinLate = new Date(2026, 11, 17, 12, 15, 0);

    expect(graceLeft(end, tenMinLate)).toBe(5);
    expect(lateHours(end, tenMinLate)).toBe(0);
    expect(lateFeeFor(end, tenMinLate)).toBe(0);
    expect(lateFeeFor(end, fifteenMinLate)).toBe(0);
  });

  test('late fee: charges ₱5 per late hour after 15-minute grace period', () => {
    const end = new Date(2026, 11, 17, 12, 0, 0);
    const twentyMinLate = new Date(2026, 11, 17, 12, 20, 0); // 1 started hour
    const twoHrsTenMinLate = new Date(2026, 11, 17, 14, 10, 0); // 3 started hours

    expect(graceLeft(end, twentyMinLate)).toBe(0);
    expect(lateFeeFor(end, twentyMinLate)).toBe(5);
    expect(lateFeeFor(end, twoHrsTenMinLate)).toBe(15);
  });

  test('fee cap & overnight fee: never exceeds ₱50 and charges flat ₱50 after 9:00 PM closing', () => {
    const morningEnd = new Date(2026, 11, 17, 8, 0, 0);
    const elevenHoursLate = new Date(2026, 11, 17, 19, 30, 0); // 12 late hrs -> capped at 50
    expect(lateFeeFor(morningEnd, elevenHoursLate)).toBe(LATE.max);

    const eveningEnd = new Date(2026, 11, 17, 20, 30, 0);
    const afterClosing = new Date(2026, 11, 17, 21, 20, 0); // past 9:00 PM closing
    expect(isOvernight(eveningEnd, afterClosing)).toBe(true);
    expect(lateFeeFor(eveningEnd, afterClosing)).toBe(RULES.maxLateFee);
  });

  test('feesFor computes full reservation fee breakdown accurately', () => {
    const reservation = {
      status: 'stored',
      start_time: new Date(2026, 11, 17, 10, 0, 0).toISOString(),
      end_time: new Date(2026, 11, 17, 12, 0, 0).toISOString(),
    };
    const retrievedAt = new Date(2026, 11, 17, 13, 25, 0); // 1 hr 25 min late -> 2 late hrs (₱10)

    const breakdown = feesFor(reservation, retrievedAt);
    expect(breakdown).toEqual({
      hours: 2,
      late_hours: 2,
      overnight: false,
      drop_off: 5,
      retrieval: 10,
      late_fee: 10,
      due_at_retrieval: 20,
      total: 25,
    });
  });

  test('isOpenNow allows 7:00 AM up to 9:00 PM and rejects closed hours', () => {
    expect(isOpenNow(new Date(2026, 11, 17, 6, 59, 0))).toBe(false);
    expect(isOpenNow(new Date(2026, 11, 17, 7, 0, 0))).toBe(true);
    expect(isOpenNow(new Date(2026, 11, 17, 20, 59, 0))).toBe(true);
    expect(isOpenNow(new Date(2026, 11, 17, 21, 0, 0))).toBe(false);
  });
});