import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { useMobileCart } from '../../src/context/CartContext';
import { useMobileLanguage } from '../../src/context/LanguageContext';

export default function TabLayout() {
  const { t } = useMobileLanguage();
  const { totalQuantity } = useMobileCart();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#0071E3',
        tabBarInactiveTintColor: '#6E6E73',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E5E5E7',
          height: 60,
          paddingBottom: 6,
          paddingTop: 4,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t.tabs.home,
          tabBarIcon: ({ focused, size }) => (
            <Ionicons name="home-outline" size={size} color={focused ? '#0071E3' : '#6E6E73'} />
          ),
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          title: t.tabs.shop,
          tabBarIcon: ({ focused, size }) => (
            <Ionicons name="grid-outline" size={size} color={focused ? '#0071E3' : '#6E6E73'} />
          ),
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: t.tabs.cart,
          tabBarBadge: totalQuantity > 0 ? totalQuantity : undefined,
          tabBarBadgeStyle: { backgroundColor: '#0071E3', color: '#FFFFFF', fontSize: 10 },
          tabBarIcon: ({ focused, size }) => (
            <Ionicons name="bag-outline" size={size} color={focused ? '#0071E3' : '#6E6E73'} />
          ),
        }}
      />
      <Tabs.Screen
        name="info"
        options={{
          title: t.tabs.info,
          tabBarIcon: ({ focused, size }) => (
            <Ionicons name="information-circle-outline" size={size} color={focused ? '#0071E3' : '#6E6E73'} />
          ),
        }}
      />
    </Tabs>
  );
}
