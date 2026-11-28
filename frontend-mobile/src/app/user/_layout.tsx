import React from 'react';
import { Stack } from 'expo-router';

export default function UserLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="events/[id]" />
      <Stack.Screen name="checkout/[id]" />
      <Stack.Screen name="orders/[id]" />
      <Stack.Screen name="payment/[id]" />
      <Stack.Screen name="tickets/[id]" />
      <Stack.Screen name="edit-profile" />
      <Stack.Screen name="notifications" />
    </Stack>
  );
}