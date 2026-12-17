import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import LoginScreen from '../src/screens/auth/LoginScreen';
import ReserveScreen from '../src/screens/student/ReserveScreen';
import api from '../src/api';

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
  return {
    Ionicons: ({ name }) => React.createElement(Text, null, name),
  };
});

jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    useNavigation: () => ({
      goBack: jest.fn(),
      canGoBack: () => true,
      navigate: jest.fn(),
      replace: jest.fn(),
    }),
    useFocusEffect: (callback) => {
      React.useEffect(() => callback(), [callback]);
    },
  };
});

const mockSignIn = jest.fn();
let mockUser = { id: 1, name: 'Juan Dela Cruz', role: 'student', blocked_until: null };

jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
    signIn: mockSignIn,
  }),
}));

let mockActiveReservation = null;
const mockSetActive = jest.fn();

jest.mock('../src/context/ReservationContext', () => ({
  useReservation: () => ({
    active: mockActiveReservation,
    setActive: mockSetActive,
  }),
}));

jest.mock('../src/api', () => ({
  __esModule: true,
  default: {
    getHome: jest.fn(),
    getLockers: jest.fn(),
    createReservation: jest.fn(),
  },
}));

describe('LoginScreen Error Handling Flow', () => {
  const navigation = { navigate: jest.fn(), replace: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('displays field validation errors when submitting empty login form', async () => {
    mockSignIn.mockRejectedValueOnce({
      errors: {
        email: ['The email field is required.'],
        password: ['The password field is required.'],
      },
    });

    await render(<LoginScreen navigation={navigation} route={{ params: {} }} />);

    await fireEvent.press(screen.getByText('Log In'));

    expect(await screen.findByText('The email field is required.')).toBeTruthy();
    expect(screen.getByText('The password field is required.')).toBeTruthy();
  });

  test('displays backend error message on invalid credentials', async () => {
    mockSignIn.mockRejectedValueOnce(new Error('Invalid email or password.'));

    await render(<LoginScreen navigation={navigation} route={{ params: {} }} />);

    await fireEvent.changeText(
      screen.getByPlaceholderText('Ex. juan.dela.cruz@gmail.com'),
      'wrong@gmail.com'
    );
    await fireEvent.changeText(
      screen.getByPlaceholderText('Enter your password'),
      'wrongpassword'
    );
    await fireEvent.press(screen.getByText('Log In'));

    expect(mockSignIn).toHaveBeenCalledWith('wrong@gmail.com', 'wrongpassword');
    expect(await screen.findByText('Invalid email or password.')).toBeTruthy();
  });
});

describe('ReserveScreen Validation Flow', () => {
  const navigation = { navigate: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUser = { id: 1, name: 'Juan Dela Cruz', role: 'student', blocked_until: null };
    mockActiveReservation = null;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('blocks reserving when lockers are outside 7:00 AM - 9:00 PM opening hours', async () => {
    jest.useFakeTimers({
      now: new Date(2026, 11, 17, 22, 0, 0), // 10:00 PM (closed)
      doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
    });

    api.getHome.mockResolvedValue({ active_reservation: null });
    api.getLockers.mockResolvedValue({
      lockers: [{ id: 1, number: '01', status: 'available' }],
    });

    await render(<ReserveScreen navigation={navigation} />);

    expect(await screen.findByText('Lockers are closed')).toBeTruthy();
  });

  test('prevents creating a second reservation when student already has an active one', async () => {
    jest.useFakeTimers({
      now: new Date(2026, 11, 17, 10, 0, 0), // 10:00 AM (open)
      doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
    });

    mockActiveReservation = {
      id: 99,
      locker: { number: '03' },
      start_time: new Date(2026, 11, 17, 9, 0, 0).toISOString(),
      end_time: new Date(2026, 11, 17, 12, 0, 0).toISOString(),
    };

    api.getHome.mockResolvedValue({ active_reservation: mockActiveReservation });
    api.getLockers.mockResolvedValue({ lockers: [] });

    await render(<ReserveScreen navigation={navigation} />);

    expect(await screen.findByText('You already have a reservation')).toBeTruthy();
  });

  test('requires selecting a free locker and displays backend validation error on conflict', async () => {
    jest.useFakeTimers({
      now: new Date(2026, 11, 17, 10, 0, 0), // 10:00 AM (open)
      doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
    });

    api.getHome.mockResolvedValue({ active_reservation: null });
    api.getLockers.mockResolvedValue({
      lockers: [
        { id: 1, number: '01', status: 'available' },
        { id: 2, number: '02', status: 'occupied' },
      ],
    });
    api.createReservation.mockRejectedValueOnce({
      errors: { locker_id: ['Locker 01 was just taken by another student.'] },
    });

    await render(<ReserveScreen navigation={navigation} />);

    expect((await screen.findAllByText('Choose a locker')).length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByLabelText('Locker 01, Free'));
    await fireEvent.press(screen.getByText('Reserve Locker 01'));

    expect(
      await screen.findByText('Locker 01 was just taken by another student.')
    ).toBeTruthy();
  });
});