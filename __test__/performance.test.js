// Performance check: typing in the admin search box must not re-render the reservation rows.
// Each completed row calls feesFor() when it renders, so we count those calls while typing.
import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react-native';
import * as pricing from '../src/utils/pricing';
import AdminReservationsScreen from '../src/screens/admin/AdminReservationsScreen';

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    SafeAreaProvider: ({ children }) => children,
    SafeAreaView: ({ children, style }) => React.createElement(View, { style }, children),
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return { Ionicons: ({ name }) => React.createElement(Text, null, name) };
});

jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    useNavigation: () => ({ goBack: jest.fn(), canGoBack: () => true, navigate: jest.fn() }),
    useFocusEffect: (callback) => {
      React.useEffect(() => callback(), [callback]);
    },
  };
});

const mockReservations = Array.from({ length: 300 }, (_, i) => ({
  id: i + 1,
  status: 'completed',
  is_late: false,
  locker: { number: String((i % 5) + 1).padStart(2, '0') },
  user: { name: `Student ${i}`, email: `student${i}@test.com` },
  start_time: new Date(2026, 11, 1, 9, 0).toISOString(),
  end_time: new Date(2026, 11, 1, 12, 0).toISOString(),
  retrieved_at: new Date(2026, 11, 1, 13, 0).toISOString(),
}));

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { adminReservations: jest.fn(async () => ({ reservations: mockReservations })) },
}));

describe('Admin Reservations performance', () => {
  test('typing in the search box does not re-render the rows', async () => {
    await render(<AdminReservationsScreen />);
    await screen.findByText('Student 0');

    const feesSpy = jest.spyOn(pricing, 'feesFor');
    const search = screen.getByPlaceholderText('Name, email, or locker');
    const word = 'juan dela';
    for (let k = 1; k <= word.length; k++) {
      await act(async () => {
        fireEvent.changeText(search, word.slice(0, k));
      });
    }

    // Before the optimization this was 90 (10 visible rows x 9 keystrokes)
    expect(feesSpy).not.toHaveBeenCalled();
    feesSpy.mockRestore();
  });
});
