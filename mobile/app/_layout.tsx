import { Stack, useRootNavigationState, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef } from 'react';
import { Linking } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MobileCartProvider } from '../src/context/CartContext';
import { MobileLanguageProvider } from '../src/context/LanguageContext';

function DeepLinkBridge() {
  const router = useRouter();
  const rootNavState = useRootNavigationState();
  const isNavReady = Boolean(rootNavState?.key);
  const lastHandledRef = useRef('');

  useEffect(() => {
    if (!isNavReady) return;

    const routeFromUrl = (url: string | null | undefined) => {
      if (!url) return;
      const lower = url.toLowerCase();
      if (!lower.startsWith('gsfsimou://')) return;
      if (lastHandledRef.current === url) return;
      lastHandledRef.current = url;

      if (lower.startsWith('gsfsimou://checkout')) {
        router.replace('/checkout');
        return;
      }

      if (lower.startsWith('gsfsimou://order/satim-verify')) {
        const match = url.match(/[?&](?:orderId|mdOrder)=([^&#]+)/i);
        const orderId = match?.[1] ? decodeURIComponent(match[1]) : '';
        if (orderId) {
          router.replace({
            pathname: '/order/satim-verify',
            params: { orderId },
          });
        }
      }
    };

    Linking.getInitialURL().then(routeFromUrl).catch(() => {});
    const sub = Linking.addEventListener('url', ({ url }) => {
      lastHandledRef.current = '';
      routeFromUrl(url);
    });
    return () => sub.remove();
  }, [isNavReady, router]);

  return null;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <MobileLanguageProvider>
        <MobileCartProvider>
          <DeepLinkBridge />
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
