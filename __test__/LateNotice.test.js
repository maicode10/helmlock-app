import React from 'react';
import { render, screen } from '@testing-library/react-native';
import LateNotice from '../src/components/LateNotice';
import { peso } from '../src/utils/pricing';

jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return {
    Ionicons: ({ name }) => React.createElement(Text, null, name),
  };
});

describe('LateNotice Component', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('renders nothing when reservation is not stored or not late', async () => {
    const { toJSON } = await render(
      <LateNotice reservation={{ status: 'reserved', is_late: false }} />
    );
    expect(toJSON()).toBeNull();
  });

  test('shows free grace-period countdown warning when within 15 minutes past end_time', async () => {
    const end = new Date(2026, 11, 17, 12, 0, 0);
    const now = new Date(2026, 11, 17, 12, 10, 0); // 10 min late -> 5 min grace left
    jest.spyOn(Date, 'now').mockReturnValue(now.getTime());

    await render(
      <LateNotice
        reservation={{
          status: 'stored',
          is_late: true,
          start_time: new Date(2026, 11, 17, 10, 0, 0).toISOString(),
          end_time: end.toISOString(),
        }}
      />
    );

    expect(
      screen.getByText(/Get your helmet within 5 minutes to avoid a late fee/i)
    ).toBeTruthy();
  });

  test('shows late fee and total retrieval amount after grace period expires', async () => {
    const start = new Date(2026, 11, 17, 10, 0, 0);
    const end = new Date(2026, 11, 17, 12, 0, 0); // 2 hrs = ₱10 retrieval
    const now = new Date(2026, 11, 17, 13, 20, 0); // 2 late hrs = ₱10 late fee -> ₱20 due
    jest.spyOn(Date, 'now').mockReturnValue(now.getTime());

    await render(
      <LateNotice
        reservation={{
          status: 'stored',
          is_late: true,
          start_time: start.toISOString(),
          end_time: end.toISOString(),
        }}
      />
    );

    expect(screen.getByText(new RegExp(`${peso(10)} late fee`, 'i'))).toBeTruthy();
    expect(screen.getByText(new RegExp(`Pay ${peso(20)} at the locker`, 'i'))).toBeTruthy();
  });

  test('shows flat ₱50 overnight notice when helmet is left past 9:00 PM closing', async () => {
    const start = new Date(2026, 11, 17, 18, 0, 0);
    const end = new Date(2026, 11, 17, 20, 0, 0); // 2 hrs = ₱10 retrieval
    const now = new Date(2026, 11, 17, 21, 30, 0); // past 9:00 PM -> ₱50 overnight -> ₱60 due
    jest.spyOn(Date, 'now').mockReturnValue(now.getTime());

    await render(
      <LateNotice
        reservation={{
          status: 'stored',
          is_late: true,
          start_time: start.toISOString(),
          end_time: end.toISOString(),
        }}
      />
    );

    expect(screen.getByText(/helmet was left overnight/i)).toBeTruthy();
    expect(screen.getByText(new RegExp(`Pay ${peso(60)} at the locker`, 'i'))).toBeTruthy();
  });
});