import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';

// Configurar cómo se manejan las notificaciones cuando la app está en foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Solicita permisos para notificaciones push
 */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  let token: string | null = null;

  // Verificar que es un dispositivo físico (no funciona en simuladores sin configuración adicional)
  if (!Device.isDevice) {
    console.warn('Las notificaciones push solo funcionan en dispositivos físicos');
    return null;
  }

  // Verificar permisos existentes
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  // Si no tiene permisos, solicitarlos
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.warn('Permisos de notificaciones denegados');
    return null;
  }

  // Obtener el token de Expo Push Notification
  try {
    // Intentar obtener projectId de varias fuentes
    let projectId: string | undefined;
    
    // Opción 1: De Constants (recomendado)
    if (Constants.expoConfig?.extra?.eas?.projectId) {
      projectId = Constants.expoConfig.extra.eas.projectId;
    } else if (Constants.expoConfig?.slug) {
      projectId = Constants.expoConfig.slug;
    } else if (Constants.easConfig?.projectId) {
      projectId = Constants.easConfig.projectId;
    }
    
    // Opción 2: Del app.json (slug)
    if (!projectId) {
      projectId = 'UniFood'; // Tu slug del app.json
    }
    
    console.log('Usando projectId para notificaciones:', projectId);
    
    // Intentar obtener token con projectId
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: projectId,
    });
    
    token = tokenData.data;
    console.log('Token de notificaciones obtenido:', token);
  } catch (error: any) {
    console.error('Error al obtener token de notificaciones:', error);
    
    // Si el error es por FCM no configurado en development builds, intentar sin projectId
    if (error?.message?.includes('FCM') || error?.message?.includes('FirebaseApp')) {
      console.log('FCM no configurado, intentando con Expo Push Notifications directamente...');
      try {
        // En development builds sin FCM, intentar sin projectId
        const tokenData = await Notifications.getExpoPushTokenAsync();
        token = tokenData.data;
        console.log('Token obtenido sin FCM:', token);
      } catch (retryError) {
        console.warn('No se pudo obtener token. Las notificaciones pueden no funcionar en este build.');
        console.warn('Para notificaciones completas, configura FCM o usa un build de producción.');
        // No retornar null inmediatamente, dejar que el usuario pruebe
        return null;
      }
    } else if (error?.message?.includes('projectId')) {
      // Si el error es solo por projectId, intentar sin especificarlo
      console.log('Intentando sin projectId explícito...');
      try {
        const tokenData = await Notifications.getExpoPushTokenAsync();
        token = tokenData.data;
        console.log('Token obtenido sin projectId:', token);
      } catch (retryError) {
        console.error('Error en segundo intento:', retryError);
        return null;
      }
    } else {
      return null;
    }
  }

  // Configuraciones específicas para Android
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF6B35',
      sound: 'default',
    });
  }

  return token;
}

/**
 * Guarda el token de notificaciones en Firestore para el usuario actual
 */
export async function saveNotificationToken(userId: string, token: string | null): Promise<void> {
  if (!token) {
    console.warn('No hay token para guardar');
    return;
  }

  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      notificationToken: token,
      notificationTokenUpdatedAt: new Date().toISOString(),
    });
    console.log('Token de notificaciones guardado en Firestore');
  } catch (error) {
    console.error('Error al guardar token de notificaciones:', error);
    // Si el documento no existe, lo creamos (no debería pasar normalmente)
    if (error instanceof Error && error.message.includes('not found')) {
      console.warn('Documento de usuario no encontrado, no se puede guardar el token');
    }
  }
}

/**
 * Elimina el token de notificaciones al cerrar sesión (opcional)
 */
export async function removeNotificationToken(userId: string): Promise<void> {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      notificationToken: null,
      notificationTokenUpdatedAt: new Date().toISOString(),
    });
    console.log('Token de notificaciones eliminado');
  } catch (error) {
    console.error('Error al eliminar token de notificaciones:', error);
  }
}

/**
 * Obtiene el token guardado del usuario (por si se necesita verificar)
 */
export async function getUserNotificationToken(userId: string): Promise<string | null> {
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);
    
    if (userSnap.exists()) {
      return userSnap.data().notificationToken || null;
    }
    return null;
  } catch (error) {
    console.error('Error al obtener token del usuario:', error);
    return null;
  }
}

/**
 * Configura listeners para notificaciones recibidas y presionadas
 */
export function setupNotificationListeners(
  onNotificationReceived?: (notification: Notifications.Notification) => void,
  onNotificationTapped?: (response: Notifications.NotificationResponse) => void
) {
  // Listener para cuando se recibe una notificación (app en foreground)
  const receivedListener = Notifications.addNotificationReceivedListener((notification) => {
    console.log('Notificación recibida:', notification);
    if (onNotificationReceived) {
      onNotificationReceived(notification);
    }
  });

  // Listener para cuando el usuario presiona una notificación
  const responseListener = Notifications.addNotificationResponseReceivedListener((response) => {
    console.log('Notificación presionada:', response);
    if (onNotificationTapped) {
      onNotificationTapped(response);
    }
  });

  // Retornar función para limpiar listeners
  return () => {
    try {
      if (receivedListener && typeof receivedListener.remove === 'function') {
        receivedListener.remove();
      }
      if (responseListener && typeof responseListener.remove === 'function') {
        responseListener.remove();
      }
    } catch (error) {
      console.warn('Error al remover listeners de notificaciones:', error);
      // No lanzar error, solo registrar el warning
    }
  };
}

/**
 * Obtiene el último token de notificaciones (para verificar)
 */
export async function getLastNotificationToken(): Promise<string | null> {
  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId || 
                      Constants.expoConfig?.slug ||
                      'UniFood';
    
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: projectId,
    });
    return tokenData.data;
  } catch (error) {
    console.error('Error al obtener último token:', error);
    return null;
  }
}

