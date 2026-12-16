import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { ReservationProvider } from './src/context/ReservationContext';
import RootNavigator from './src/navigation/RootNavigator';
import { colors } from './src/theme';

// Dark navigation colors so screen changes never flash white
const navTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.ink, card: colors.surfaceSolid, border: colors.line, primary: colors.brandBright, text: colors.text },
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ReservationProvider>
          <NavigationContainer theme={navTheme}>
            <StatusBar style="light" />
            <RootNavigator />
          </NavigationContainer>
        </ReservationProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}