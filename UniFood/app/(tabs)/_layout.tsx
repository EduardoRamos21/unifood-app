import { Tabs } from 'expo-router';
import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Utensils, ShoppingBag } from 'lucide-react-native';

import { HapticTab } from '@/components/haptic-tab';
import { StudentColors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: StudentColors.backgroundLight }} edges={['top']}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: StudentColors.primary,
          tabBarInactiveTintColor: StudentColors.textSecondary,
          headerShown: false,
          tabBarButton: HapticTab,
          tabBarStyle: {
            backgroundColor: StudentColors.background,
            borderTopWidth: 0,
            elevation: 8,
            shadowColor: StudentColors.shadow,
            shadowOffset: { width: 0, height: -2 },
            shadowOpacity: 0.1,
            shadowRadius: 8,
            height: 60,
            paddingBottom: 8,
            paddingTop: 8,
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '600',
            marginTop: 4,
          },
        }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Cafeterías',
          tabBarIcon: ({ color, size }) => (
            <Utensils size={size} color={color} strokeWidth={2.5} />
          ),
        }}
      />
      <Tabs.Screen
        name="pedidos"
        options={{
          title: 'Mis Pedidos',
          tabBarIcon: ({ color, size }) => (
            <ShoppingBag size={size} color={color} strokeWidth={2.5} />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          href: null, // Ocultar el tab explore
        }}
      />
    </Tabs>
    </SafeAreaView>
  );
}
