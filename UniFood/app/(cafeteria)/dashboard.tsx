import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { signOut } from 'firebase/auth';
import { collection, query, where, onSnapshot, getDocs } from 'firebase/firestore';
import { auth, db } from '../../firebaseConfig';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export default function CafeteriaDashboard() {
  const { user, userData } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState({
    totalPedidos: 0,
    pedidosPendientes: 0,
    totalProductos: 0,
    productosDisponibles: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!userData?.cafeteriaId) {
      setIsLoading(false);
      return;
    }

    // Escuchar pedidos en tiempo real
    const ordersRef = collection(db, 'orders');
    const ordersQuery = query(
      ordersRef,
      where('cafeteriaId', '==', userData.cafeteriaId)
    );

    const unsubscribeOrders = onSnapshot(
      ordersQuery,
      (snapshot) => {
        const allOrders = snapshot.docs.map((doc) => doc.data());
        const totalPedidos = allOrders.length;
        
        // Contar pedidos pendientes (pendiente, recibido, en_preparacion)
        const pedidosPendientes = allOrders.filter(
          (order) => ['pendiente', 'recibido', 'en_preparacion'].includes(order.status)
        ).length;

        setStats((prev) => ({
          ...prev,
          totalPedidos,
          pedidosPendientes,
        }));
      },
      (error) => {
        console.error('Error al escuchar pedidos:', error);
      }
    );

    // Escuchar productos en tiempo real
    const productsRef = collection(
      db,
      'cafeterias',
      userData.cafeteriaId,
      'products'
    );

    const unsubscribeProducts = onSnapshot(
      productsRef,
      (snapshot) => {
        const allProducts = snapshot.docs.map((doc) => doc.data());
        const totalProductos = allProducts.length;
        const productosDisponibles = allProducts.filter(
          (product) => product.disponible === true
        ).length;

        setStats((prev) => ({
          ...prev,
          totalProductos,
          productosDisponibles,
        }));
        setIsLoading(false);
      },
      (error) => {
        console.error('Error al escuchar productos:', error);
        setIsLoading(false);
      }
    );

    return () => {
      unsubscribeOrders();
      unsubscribeProducts();
    };
  }, [userData?.cafeteriaId]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.loadingText}>Cargando...</Text>
      </View>
    );
  }

  if (!userData?.cafeteriaId) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color="#999" />
        <Text style={styles.errorText}>No tienes una cafetería asignada</Text>
        <Text style={styles.errorSubtext}>
          Contacta al administrador para que te asigne una cafetería
        </Text>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={Colors.light.white} />
          <Text style={styles.logoutButtonText}>Cerrar Sesión</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.header}>
        <Ionicons name="restaurant" size={48} color={Colors.light.primary} />
        <Text style={styles.title}>Panel de Cafetería</Text>
        <Text style={styles.subtitle}>Bienvenido, {userData?.nombre || user?.email}</Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: '#FFA50020' }]}>
            <Ionicons name="receipt" size={24} color="#FFA500" />
          </View>
          <Text style={styles.statValue}>{stats.pedidosPendientes}</Text>
          <Text style={styles.statLabel}>Pedidos Pendientes</Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: '#4ECDC420' }]}>
            <Ionicons name="list" size={24} color="#4ECDC4" />
          </View>
          <Text style={styles.statValue}>{stats.totalPedidos}</Text>
          <Text style={styles.statLabel}>Total Pedidos</Text>
        </View>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: '#34C75920' }]}>
            <Ionicons name="checkmark-circle" size={24} color="#34C759" />
          </View>
          <Text style={styles.statValue}>{stats.productosDisponibles}</Text>
          <Text style={styles.statLabel}>Productos Disponibles</Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: '#2196F320' }]}>
            <Ionicons name="cube" size={24} color="#2196F3" />
          </View>
          <Text style={styles.statValue}>{stats.totalProductos}</Text>
          <Text style={styles.statLabel}>Total Productos</Text>
        </View>
      </View>

      <View style={styles.quickActions}>
        <Text style={styles.sectionTitle}>Acciones Rápidas</Text>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => router.push('/(cafeteria)/pedidos')}
        >
          <View style={styles.actionIconContainer}>
            <Ionicons name="receipt" size={24} color={Colors.light.primary} />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Ver Pedidos</Text>
            <Text style={styles.actionSubtitle}>
              {stats.pedidosPendientes > 0
                ? `${stats.pedidosPendientes} pendientes`
                : 'No hay pedidos pendientes'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#999" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => router.push('/(cafeteria)/menu')}
        >
          <View style={styles.actionIconContainer}>
            <Ionicons name="restaurant" size={24} color={Colors.light.primary} />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Gestionar Menú</Text>
            <Text style={styles.actionSubtitle}>
              {stats.totalProductos} productos en el menú
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#999" />
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={20} color={Colors.light.white} />
        <Text style={styles.logoutButtonText}>Cerrar Sesión</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 24,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.light.background,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    backgroundColor: Colors.light.background,
  },
  errorText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
    textAlign: 'center',
  },
  errorSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
    marginBottom: 24,
  },
  header: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginTop: 12,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.light.white,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  quickActions: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginBottom: 12,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 4,
  },
  actionSubtitle: {
    fontSize: 12,
    color: '#666',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.primary,
    borderRadius: 10,
    padding: 16,
    marginTop: 24,
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  logoutButtonText: {
    color: Colors.light.white,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});
