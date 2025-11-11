import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  RefreshControl,
  Animated,
} from 'react-native';
import { StudentColors } from '@/constants/theme';
import { useRouter } from 'expo-router';
import { collection, getDocs } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { auth, db } from '../../firebaseConfig';
import { UtensilsCrossed, LogOut, Clock, ChevronRight } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';

interface Cafeteria {
  id: string;
  nombre: string;
  logo?: string;
  descripcion?: string;
  horario?: string;
}

// Colores para alternar en las cards (paleta vibrante sin naranja como fondo)
const cardColors = [
  { bg: StudentColors.background, accent: StudentColors.blue },
  { bg: '#E8F5E9', accent: StudentColors.green },
  { bg: '#E3F2FD', accent: StudentColors.blue },
  { bg: '#F3E5F5', accent: StudentColors.purple },
  { bg: '#FFF3E0', accent: StudentColors.yellow },
  { bg: '#FCE4EC', accent: StudentColors.pink },
  { bg: '#E0F2F1', accent: StudentColors.teal },
];

export default function CafeteriasScreen() {
  const { user, userData } = useAuth();
  const [cafeterias, setCafeterias] = useState<Cafeteria[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const cardAnims = useRef<Animated.Value[]>([]).current;

  useEffect(() => {
    // Animación inicial del header
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    // Inicializar animaciones para cada card
    if (cafeterias.length > 0) {
      cafeterias.forEach((_, index) => {
        if (!cardAnims[index]) {
          cardAnims[index] = new Animated.Value(0);
          Animated.timing(cardAnims[index], {
            toValue: 1,
            duration: 400,
            delay: index * 100, // Stagger effect
            useNativeDriver: true,
          }).start();
        }
      });
    }
  }, [cafeterias]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  };

  const fetchCafeterias = async () => {
    try {
      const cafeteriasRef = collection(db, 'cafeterias');
      const snapshot = await getDocs(cafeteriasRef);
      const cafeteriasData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Cafeteria[];
      setCafeterias(cafeteriasData);
    } catch (error) {
      console.error('Error al cargar cafeterías:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchCafeterias();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchCafeterias();
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={StudentColors.primary} />
        <Text style={styles.loadingText}>Cargando cafeterías...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header rediseñado con iconos profesionales */}
      <Animated.View style={[styles.header, { opacity: fadeAnim }]}>
        <View style={styles.headerTop}>
          <View style={styles.headerInfo}>
            <View style={styles.iconContainer}>
              <UtensilsCrossed size={28} color={StudentColors.primary} />
            </View>
            <View style={styles.headerTextContainer}>
              <Text style={styles.title}>Explora Cafeterías</Text>
              <Text style={styles.subtitle}>
                {cafeterias.length > 0
                  ? `${cafeterias.length} cafetería${cafeterias.length !== 1 ? 's' : ''} disponible${cafeterias.length !== 1 ? 's' : ''}`
                  : 'Descubre deliciosas opciones'}
              </Text>
            </View>
          </View>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <LogOut size={20} color={StudentColors.textSecondary} />
          </TouchableOpacity>
        </View>
      </Animated.View>

      {cafeterias.length === 0 ? (
        <Animated.View style={[styles.emptyContainer, { opacity: fadeAnim }]}>
          <UtensilsCrossed size={64} color={StudentColors.textSecondary} strokeWidth={1.5} />
          <Text style={styles.emptyText}>No hay cafeterías disponibles</Text>
          <Text style={styles.emptySubtext}>
            Las cafeterías aparecerán aquí cuando estén registradas
          </Text>
        </Animated.View>
      ) : (
        <View style={styles.cafeteriasList}>
          {cafeterias.map((cafeteria, index) => {
            const colorScheme = cardColors[index % cardColors.length];
            const cardAnim = cardAnims[index] || fadeAnim;
            
            return (
              <Animated.View
                key={cafeteria.id}
                style={[
                  { opacity: cardAnim },
                  {
                    transform: [
                      {
                        translateY: cardAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [20, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <TouchableOpacity
                  style={[
                    styles.cafeteriaCard,
                    { backgroundColor: colorScheme.bg },
                  ]}
                  activeOpacity={0.8}
                  onPress={() => {
                    router.push(`/cafeteria/${cafeteria.id}` as any);
                  }}
                >
                  <View style={[styles.logoContainer, { backgroundColor: colorScheme.accent + '20' }]}>
                    {cafeteria.logo ? (
                      <Image
                        source={{ uri: cafeteria.logo }}
                        style={styles.logo}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.logoPlaceholder}>
                        <UtensilsCrossed size={32} color={colorScheme.accent} />
                      </View>
                    )}
                  </View>
                  <View style={styles.cafeteriaInfo}>
                    <Text style={[styles.cafeteriaName, { color: colorScheme.accent }]}>
                      {cafeteria.nombre}
                    </Text>
                    {cafeteria.descripcion && (
                      <Text style={styles.cafeteriaDesc} numberOfLines={2}>
                        {cafeteria.descripcion}
                      </Text>
                    )}
                    {cafeteria.horario && (
                      <View style={styles.horarioContainer}>
                        <Clock size={14} color={StudentColors.textSecondary} />
                        <Text style={styles.horarioText}>{cafeteria.horario}</Text>
                      </View>
                    )}
                  </View>
                  <View style={[styles.chevronContainer, { backgroundColor: colorScheme.accent }]}>
                    <ChevronRight size={20} color="#fff" />
                  </View>
                </TouchableOpacity>
              </Animated.View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: StudentColors.backgroundLight,
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: StudentColors.backgroundLight,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: StudentColors.textSecondary,
    fontWeight: '500',
  },
  header: {
    marginBottom: 28,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: StudentColors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTextContainer: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: StudentColors.text,
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: StudentColors.textSecondary,
    fontWeight: '500',
  },
  logoutButton: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: StudentColors.background,
    borderWidth: 1,
    borderColor: StudentColors.border,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '700',
    color: StudentColors.text,
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: StudentColors.textSecondary,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 20,
  },
  cafeteriasList: {
    gap: 16,
  },
  cafeteriaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    padding: 18,
    shadowColor: StudentColors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  logoContainer: {
    width: 70,
    height: 70,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    overflow: 'hidden',
  },
  logo: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
  logoPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cafeteriaInfo: {
    flex: 1,
  },
  cafeteriaName: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  cafeteriaDesc: {
    fontSize: 13,
    color: StudentColors.textSecondary,
    marginBottom: 8,
    lineHeight: 18,
  },
  horarioContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  horarioText: {
    fontSize: 12,
    color: StudentColors.textSecondary,
    fontWeight: '500',
  },
  chevronContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
});