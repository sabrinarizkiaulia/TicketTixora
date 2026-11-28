// app/_layout.tsx
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { FavoriteProvider } from '../context/FavoriteContext';
import { colors } from '../constants/colors';

export default function RootLayout() {
  return (
    <AuthProvider>
      <FavoriteProvider>
        <CartProvider>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
              animation: 'slide_from_right',
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="auth/login" />
            <Stack.Screen name="auth/register" />
            <Stack.Screen name="user/(tabs)" />
            <Stack.Screen name="user/events/[id]" />
            <Stack.Screen name="user/events/tickets" />
            <Stack.Screen name="user/events/seats" />
            <Stack.Screen name="user/checkout" />
            <Stack.Screen name="user/orders/[id]" />
            <Stack.Screen name="user/payment/[id]" />
            <Stack.Screen name="user/tickets/[id]" />
            <Stack.Screen name="notifications" />
          </Stack>
        </CartProvider>
      </FavoriteProvider>
    </AuthProvider>
  );
}