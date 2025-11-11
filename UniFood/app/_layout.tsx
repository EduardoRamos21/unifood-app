import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { CartProvider } from '../contexts/CartContext';

export const unstable_settings = {
  anchor: '(tabs)',
};

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const { user, role, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return; // Esperar a que cargue el estado de autenticación

    // Obtener el primer segmento como string para evitar problemas de tipo
    const firstSegment = segments[0] as string;
    const inAuthGroup = firstSegment === '(auth)';

    // Rutas permitidas que no requieren redirección (rutas públicas o dinámicas)
    const allowedRoutes = ['cafeteria', 'checkout', 'modal'];
    const isAllowedRoute = allowedRoutes.some((route) => firstSegment?.startsWith(route));

    // Si estamos en una ruta permitida, no hacer nada
    if (isAllowedRoute) return;

    if (!user) {
      // Usuario no autenticado: redirigir a auth
      if (!inAuthGroup) {
        // @ts-expect-error - Expo Router types no reconocen rutas dinámicas al inicio
        router.replace('/(auth)/login');
      }
    } else if (user && role) {
      // Usuario autenticado: redirigir según rol
      if (inAuthGroup) {
        // Redirigir según el rol
        switch (role) {
          case 'student':
            router.replace('/(tabs)');
            break;
          case 'cafeteria':
            // @ts-expect-error - Expo Router types no reconocen rutas de (cafeteria) al inicio
            router.replace('/(cafeteria)/dashboard');
            break;
          case 'superadmin':
            // @ts-expect-error - Expo Router types no reconocen rutas de (admin) al inicio
            router.replace('/(admin)/dashboard');
            break;
          default:
            // Si no tiene rol válido, ir a tabs (estudiante por defecto)
            router.replace('/(tabs)');
        }
      } else {
        // Verificar que el usuario esté en el grupo correcto según su rol
        // Pero solo si no estamos en una ruta permitida
        const inTabsGroup = firstSegment === '(tabs)';
        const inCafeteriaGroup = firstSegment === '(cafeteria)';
        const inAdminGroup = firstSegment === '(admin)';

        if (role === 'student' && !inTabsGroup && !isAllowedRoute) {
          router.replace('/(tabs)');
        } else if (role === 'cafeteria' && !inCafeteriaGroup && !isAllowedRoute) {
          // @ts-expect-error - Expo Router types no reconocen rutas de (cafeteria) al inicio
          router.replace('/(cafeteria)/dashboard');
        } else if (role === 'superadmin' && !inAdminGroup && !isAllowedRoute) {
          // @ts-expect-error - Expo Router types no reconocen rutas de (admin) al inicio
          router.replace('/(admin)/dashboard');
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, role, isLoading, segments]);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(cafeteria)" options={{ headerShown: false }} />
        <Stack.Screen name="(admin)" options={{ headerShown: false }} />
        <Stack.Screen
          name="cafeteria/[id]"
          options={{ headerShown: true, title: 'Menú' }}
        />
        <Stack.Screen
          name="checkout"
          options={{ headerShown: true, title: 'Checkout', presentation: 'modal' }}
        />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <CartProvider>
        <RootLayoutNav />
      </CartProvider>
    </AuthProvider>
  );
}
