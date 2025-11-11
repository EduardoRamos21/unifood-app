import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';
import {
  registerForPushNotificationsAsync,
  saveNotificationToken,
  removeNotificationToken,
  setupNotificationListeners,
} from '../services/notifications';

type UserRole = 'student' | 'cafeteria' | 'superadmin';

interface UserData {
  uid: string;
  email: string | null;
  role: UserRole;
  nombre?: string;
  telefono?: string;
  cafeteriaId?: string;
}

interface AuthContextType {
  user: User | null;
  userData: UserData | null;
  isLoading: boolean;
  role: UserRole | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        // Obtener datos del usuario desde Firestore
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userDocSnap = await getDoc(userDocRef);

          if (userDocSnap.exists()) {
            const data = userDocSnap.data();
            setUserData({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              role: (data.role as UserRole) || 'student',
              nombre: data.nombre,
              telefono: data.telefono,
              cafeteriaId: data.cafeteriaId,
            });
          } else {
            // Si no existe el documento, crear uno con rol por defecto
            setUserData({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              role: 'student',
            });
          }

          // Registrar token de notificaciones después de obtener datos del usuario
          try {
            const token = await registerForPushNotificationsAsync();
            if (token) {
              await saveNotificationToken(firebaseUser.uid, token);
            }
          } catch (error) {
            console.error('Error al registrar notificaciones:', error);
          }
        } catch (error) {
          console.error('Error obteniendo datos del usuario:', error);
          setUserData({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            role: 'student',
          });
        }
      } else {
        setUserData(null);
      }

      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Setup listeners de notificaciones cuando el usuario esté autenticado
  useEffect(() => {
    if (!user) {
      // Si no hay usuario, no configurar listeners
      return;
    }

    let cleanup: (() => void) | undefined;

    try {
      cleanup = setupNotificationListeners(
        (notification) => {
          console.log('Notificación recibida:', notification);
        },
        (response) => {
          console.log('Usuario presionó notificación:', response);
          // Aquí puedes agregar navegación basada en el tipo de notificación
          // Por ejemplo, navegar a la pantalla de pedidos
        }
      );
    } catch (error) {
      console.warn('Error al configurar listeners de notificaciones:', error);
    }

    // Función de limpieza segura
    return () => {
      if (cleanup && typeof cleanup === 'function') {
        try {
          cleanup();
        } catch (error) {
          console.warn('Error al limpiar listeners de notificaciones:', error);
          // No lanzar error, solo registrar warning
        }
      }
    };
  }, [user]);

  const role = userData?.role || null;

  return (
    <AuthContext.Provider value={{ user, userData, isLoading, role }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return context;
}

