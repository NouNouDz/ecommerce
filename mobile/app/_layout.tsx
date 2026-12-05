import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MobileCartProvider } from '../src/context/CartContext';
import { MobileLanguageProvider } from '../src/context/LanguageContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <MobileLanguageProvider>
        <MobileCartProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: '#FFFFFF' },
              headerShadowVisible: false,
              headerTintColor: '#1D1D1F',
              headerTitleStyle: { fontWeight: '600', fontSize: 16 },
              contentStyle: { backgroundColor: '#FFFFFF' },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="product/[slug]" options={{ title: '' }} />
            <Stack.Screen name="checkout" options={{ title: 'Checkout' }} />
            <Stack.Screen name="order/[orderNumber]" options={{ title: 'Order' }} />
            <Stack.Screen name="order/satim-verify" options={{ title: 'CIB / EDAHABIA' }} />
            <Stack.Screen name="legal/[slug]" options={{ title: '' }} />
          </Stack>
        </MobileCartProvider>
      </MobileLanguageProvider>
    </SafeAreaProvider>
  );
}
