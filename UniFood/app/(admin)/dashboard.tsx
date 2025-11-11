import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { signOut } from 'firebase/auth';
import { collection, getDocs, getCountFromServer } from 'firebase/firestore';
import { auth, db } from '../../firebaseConfig';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export default function AdminDashboard() {
  const { user } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalCafeterias: 0,
    totalOrders: 0,
    students: 0,
    cafeterias: 0,
    admins: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      // Contar usuarios totales y por rol
      const usersRef = collection(db, 'users');
      const usersSnapshot = await getDocs(usersRef);
      const totalUsers = usersSnapshot.size;
      let students = 0;
      let cafeterias = 0;
      let admins = 0;

      usersSnapshot.forEach((doc) => {
        const role = doc.data().role;
        if (role === 'student') students++;
        else if (role === 'cafeteria') cafeterias++;
        else if (role === 'superadmin') admins++;
      });

      // Contar cafeterías
      const cafeteriasRef = collection(db, 'cafeterias');
      const cafeteriasSnapshot = await getDocs(cafeteriasRef);
      const totalCafeterias = cafeteriasSnapshot.size;

      // Contar pedidos
      const ordersRef = collection(db, 'orders');
      const ordersSnapshot = await getDocs(ordersRef);
      const totalOrders = ordersSnapshot.size;

      setStats({
        totalUsers,
        totalCafeterias,
        totalOrders,
        students,
        cafeterias,
        admins,
      });
    } catch (error) {
      console.error('Error al cargar estadísticas:', error);
    } finally {
      setIsLoading(false);
    }
  };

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

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.header}>
        <Ionicons name="shield" size={48} color={Colors.light.primary} />
        <Text style={styles.title}>Panel de Administración</Text>
        <Text style={styles.subtitle}>Bienvenido, {user?.email}</Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: '#2196F320' }]}>
            <Ionicons name="people" size={24} color="#2196F3" />
          </View>
          <Text style={styles.statValue}>{stats.totalUsers}</Text>
          <Text style={styles.statLabel}>Total Usuarios</Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: '#4ECDC420' }]}>
            <Ionicons name="restaurant" size={24} color="#4ECDC4" />
          </View>
          <Text style={styles.statValue}>{stats.totalCafeterias}</Text>
          <Text style={styles.statLabel}>Cafeterías</Text>
        </View>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: '#FFA50020' }]}>
            <Ionicons name="receipt" size={24} color="#FFA500" />
          </View>
          <Text style={styles.statValue}>{stats.totalOrders}</Text>
          <Text style={styles.statLabel}>Total Pedidos</Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: '#34C75920' }]}>
            <Ionicons name="school" size={24} color="#34C759" />
          </View>
          <Text style={styles.statValue}>{stats.students}</Text>
          <Text style={styles.statLabel}>Estudiantes</Text>
        </View>
      </View>

      <View style={styles.usersBreakdown}>
        <Text style={styles.sectionTitle}>Desglose de Usuarios</Text>
        <View style={styles.breakdownCard}>
          <View style={styles.breakdownItem}>
            <View style={[styles.breakdownDot, { backgroundColor: '#999' }]} />
            <Text style={styles.breakdownLabel}>Estudiantes:</Text>
            <Text style={styles.breakdownValue}>{stats.students}</Text>
          </View>
          <View style={styles.breakdownItem}>
            <View style={[styles.breakdownDot, { backgroundColor: '#4ECDC4' }]} />
            <Text style={styles.breakdownLabel}>Cafeterías:</Text>
            <Text style={styles.breakdownValue}>{stats.cafeterias}</Text>
          </View>
          <View style={styles.breakdownItem}>
            <View style={[styles.breakdownDot, { backgroundColor: Colors.light.primary }]} />
            <Text style={styles.breakdownLabel}>Administradores:</Text>
            <Text style={styles.breakdownValue}>{stats.admins}</Text>
          </View>
        </View>
      </View>

      <View style={styles.quickActions}>
        <Text style={styles.sectionTitle}>Acciones Rápidas</Text>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => router.push('/(admin)/manageCafeterias')}
        >
          <View style={styles.actionIconContainer}>
            <Ionicons name="restaurant" size={24} color={Colors.light.primary} />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Gestionar Cafeterías</Text>
            <Text style={styles.actionSubtitle}>
              {stats.totalCafeterias} cafetería{stats.totalCafeterias !== 1 ? 's' : ''} registrada
              {stats.totalCafeterias !== 1 ? 's' : ''}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#999" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => router.push('/(admin)/manageUsers')}
        >
          <View style={styles.actionIconContainer}>
            <Ionicons name="people" size={24} color={Colors.light.primary} />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Gestionar Usuarios</Text>
            <Text style={styles.actionSubtitle}>
              {stats.totalUsers} usuario{stats.totalUsers !== 1 ? 's' : ''} registrado
              {stats.totalUsers !== 1 ? 's' : ''}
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
  usersBreakdown: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginBottom: 12,
  },
  breakdownCard: {
    backgroundColor: Colors.light.white,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  breakdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  breakdownDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  breakdownLabel: {
    fontSize: 14,
    color: Colors.light.text,
    flex: 1,
  },
  breakdownValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.light.text,
  },
  quickActions: {
    marginTop: 24,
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
