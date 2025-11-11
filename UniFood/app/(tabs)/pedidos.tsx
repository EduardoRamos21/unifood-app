import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Alert,
  Animated,
} from 'react-native';
import { Colors, StudentColors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { collection, query, where, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import { Package, Search, X, Clock, School, Utensils, Trash2, Filter } from 'lucide-react-native';
import LottieView from 'lottie-react-native';

interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

interface Order {
  id: string;
  studentId: string;
  cafeteriaId: string;
  cafeteriaName?: string;
  items: OrderItem[];
  total: number;
  status: 'pendiente' | 'recibido' | 'en_preparacion' | 'listo' | 'completado';
  tipoEntrega?: 'cafeteria' | 'aula';
  salon?: string | null;
  entregado?: boolean;
  createdAt: any;
  timestamp?: any;
}

const getStatusColor = (status: Order['status']) => {
  switch (status) {
    case 'pendiente':
      return StudentColors.warning;
    case 'recibido':
      return StudentColors.secondary;
    case 'en_preparacion':
      return StudentColors.blue;
    case 'listo':
      return StudentColors.green;
    case 'completado':
      return '#666';
    default:
      return '#666';
  }
};

const getStatusText = (status: Order['status']) => {
  switch (status) {
    case 'pendiente':
      return 'Pendiente';
    case 'recibido':
      return 'Recibido';
    case 'en_preparacion':
      return 'En Preparación';
    case 'listo':
      return 'Listo para Recoger';
    case 'completado':
      return 'Completado';
    default:
      return status;
  }
};

export default function PedidosScreen() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [filterStatus, setFilterStatus] = useState<Order['status'] | 'todos'>('todos');
  const [filterDate, setFilterDate] = useState<'todos' | 'hoy' | 'semana' | 'mes'>('todos');
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const cardAnims = useRef<Animated.Value[]>([]).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    if (!user) return;

    const ordersRef = collection(db, 'orders');
    const q = query(ordersRef, where('studentId', '==', user.uid));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const ordersData = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Order[];
        
        ordersData.sort((a, b) => {
          let aTime = 0;
          let bTime = 0;
          
          if (a.timestamp?.toMillis) {
            aTime = a.timestamp.toMillis();
          } else if (a.createdAt) {
            aTime = new Date(a.createdAt).getTime();
          }
          
          if (b.timestamp?.toMillis) {
            bTime = b.timestamp.toMillis();
          } else if (b.createdAt) {
            bTime = new Date(b.createdAt).getTime();
          }
          
          return bTime - aTime;
        });
        
        setOrders(ordersData);
        setIsLoading(false);
        setRefreshing(false);
      },
      (error) => {
        console.error('Error al cargar pedidos:', error);
        setIsLoading(false);
        setRefreshing(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (orders.length > 0) {
      orders.forEach((_, index) => {
        if (!cardAnims[index]) {
          cardAnims[index] = new Animated.Value(0);
          Animated.timing(cardAnims[index], {
            toValue: 1,
            duration: 400,
            delay: index * 80,
            useNativeDriver: true,
          }).start();
        }
      });
    }
  }, [orders]);

  const filteredOrders = orders.filter((order) => {
    if (filterStatus !== 'todos' && order.status !== filterStatus) {
      return false;
    }

    if (filterDate !== 'todos') {
      const orderDate = order.timestamp?.toMillis?.() || new Date(order.createdAt || 0).getTime();
      const now = Date.now();
      const daysDiff = (now - orderDate) / (1000 * 60 * 60 * 24);

      if (filterDate === 'hoy' && daysDiff >= 1) return false;
      if (filterDate === 'semana' && daysDiff >= 7) return false;
      if (filterDate === 'mes' && daysDiff >= 30) return false;
    }

    if (searchText.trim()) {
      const searchLower = searchText.toLowerCase();
      const matchesId = order.id.toLowerCase().includes(searchLower);
      const matchesCafeteria = order.cafeteriaName?.toLowerCase().includes(searchLower);
      const matchesItems = order.items.some((item) =>
        item.name.toLowerCase().includes(searchLower)
      );
      const matchesSalon = order.salon?.toLowerCase().includes(searchLower);
      return matchesId || matchesCafeteria || matchesItems || matchesSalon;
    }

    return true;
  });

  const handleDeleteOrder = async (orderId: string, orderStatus: Order['status']) => {
    if (orderStatus !== 'completado') {
      Alert.alert(
        'No se puede eliminar',
        'Solo puedes eliminar pedidos que estén completados.'
      );
      return;
    }

    Alert.alert(
      'Eliminar Pedido',
      '¿Estás seguro de que deseas eliminar este pedido de tu historial? Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'orders', orderId));
              Alert.alert('Éxito', 'Pedido eliminado de tu historial');
            } catch (error) {
              console.error('Error al eliminar pedido:', error);
              Alert.alert('Error', 'No se pudo eliminar el pedido');
            }
          },
        },
      ]
    );
  };

  const onRefresh = () => {
    setRefreshing(true);
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.loadingText}>Cargando pedidos...</Text>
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
      <Animated.View style={[styles.header, { opacity: fadeAnim }]}>
        <View style={styles.iconContainer}>
          <Package size={32} color={StudentColors.primary} />
        </View>
        <Text style={styles.title}>Mis Pedidos</Text>
        <Text style={styles.subtitle}>Administra tu historial de pedidos</Text>
      </Animated.View>

      {/* Barra de búsqueda y filtros */}
      {orders.length > 0 && (
        <Animated.View style={[styles.filtersContainer, { opacity: fadeAnim }]}>
          <View style={styles.searchContainer}>
            <Search size={20} color="#999" />
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar por ID, cafetería, producto..."
              value={searchText}
              onChangeText={setSearchText}
              placeholderTextColor="#999"
            />
            {searchText.length > 0 && (
              <TouchableOpacity onPress={() => setSearchText('')}>
                <X size={20} color="#999" />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.filterRow}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
              <TouchableOpacity
                style={[styles.filterChip, filterStatus === 'todos' && styles.filterChipActive]}
                onPress={() => setFilterStatus('todos')}
              >
                <Text style={[styles.filterChipText, filterStatus === 'todos' && styles.filterChipTextActive]}>
                  Todos
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterChip, filterStatus === 'pendiente' && styles.filterChipActive]}
                onPress={() => setFilterStatus('pendiente')}
              >
                <Text style={[styles.filterChipText, filterStatus === 'pendiente' && styles.filterChipTextActive]}>
                  Pendiente
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterChip, filterStatus === 'en_preparacion' && styles.filterChipActive]}
                onPress={() => setFilterStatus('en_preparacion')}
              >
                <Text style={[styles.filterChipText, filterStatus === 'en_preparacion' && styles.filterChipTextActive]}>
                  En Preparación
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterChip, filterStatus === 'listo' && styles.filterChipActive]}
                onPress={() => setFilterStatus('listo')}
              >
                <Text style={[styles.filterChipText, filterStatus === 'listo' && styles.filterChipTextActive]}>
                  Listo
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterChip, filterStatus === 'completado' && styles.filterChipActive]}
                onPress={() => setFilterStatus('completado')}
              >
                <Text style={[styles.filterChipText, filterStatus === 'completado' && styles.filterChipTextActive]}>
                  Completado
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>

          <View style={styles.filterRow}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
              <TouchableOpacity
                style={[styles.filterChip, filterDate === 'todos' && styles.filterChipActive]}
                onPress={() => setFilterDate('todos')}
              >
                <Text style={[styles.filterChipText, filterDate === 'todos' && styles.filterChipTextActive]}>
                  Todas las fechas
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterChip, filterDate === 'hoy' && styles.filterChipActive]}
                onPress={() => setFilterDate('hoy')}
              >
                <Text style={[styles.filterChipText, filterDate === 'hoy' && styles.filterChipTextActive]}>
                  Hoy
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterChip, filterDate === 'semana' && styles.filterChipActive]}
                onPress={() => setFilterDate('semana')}
              >
                <Text style={[styles.filterChipText, filterDate === 'semana' && styles.filterChipTextActive]}>
                  Esta semana
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterChip, filterDate === 'mes' && styles.filterChipActive]}
                onPress={() => setFilterDate('mes')}
              >
                <Text style={[styles.filterChipText, filterDate === 'mes' && styles.filterChipTextActive]}>
                  Este mes
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </Animated.View>
      )}

      {orders.length === 0 ? (
        <Animated.View style={[styles.emptyContainer, { opacity: fadeAnim }]}>
          <LottieView
            source={require('../../assets/animations/empty-orders.json')}
            autoPlay
            loop
            style={styles.lottieAnimation}
          />
          <Text style={styles.emptyText}>No tienes pedidos aún</Text>
          <Text style={styles.emptySubtext}>
            Tus pedidos aparecerán aquí cuando hagas tu primera orden
          </Text>
        </Animated.View>
      ) : filteredOrders.length === 0 ? (
        <Animated.View style={[styles.emptyContainer, { opacity: fadeAnim }]}>
          <Search size={64} color={StudentColors.textSecondary} strokeWidth={1.5} />
          <Text style={styles.emptyText}>No se encontraron pedidos</Text>
          <Text style={styles.emptySubtext}>
            Intenta ajustar los filtros o la búsqueda
          </Text>
        </Animated.View>
      ) : (
        <View style={styles.ordersList}>
          {filteredOrders.map((order, index) => {
            const cardAnim = cardAnims[index] || fadeAnim;
            
            return (
              <Animated.View
                key={order.id}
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
                <View style={styles.orderCard}>
                  <View style={styles.orderHeader}>
                    <View style={styles.orderHeaderLeft}>
                      <Text style={styles.orderId}>Pedido #{order.id.slice(0, 8)}</Text>
                      {order.cafeteriaName && (
                        <Text style={styles.cafeteriaName}>{order.cafeteriaName}</Text>
                      )}
                    </View>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: getStatusColor(order.status) },
                      ]}
                    >
                      <Text style={styles.statusText}>
                        {getStatusText(order.status)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.itemsContainer}>
                    {order.items.map((item, itemIndex) => (
                      <View key={itemIndex} style={styles.orderItem}>
                        <Text style={styles.itemName}>
                          {item.quantity}x {item.name}
                        </Text>
                        <Text style={styles.itemPrice}>
                          ${(item.price * item.quantity).toFixed(2)}
                        </Text>
                      </View>
                    ))}
                  </View>

                  {(order.tipoEntrega === 'aula' || order.tipoEntrega === 'cafeteria') && (
                    <View style={styles.deliveryInfo}>
                      {order.tipoEntrega === 'aula' ? (
                        <School size={16} color={StudentColors.primary} />
                      ) : (
                        <Utensils size={16} color={StudentColors.primary} />
                      )}
                      <Text style={styles.deliveryText}>
                        {order.tipoEntrega === 'aula' 
                          ? `Entrega en aula: ${order.salon || 'No especificado'}`
                          : 'Recoger en cafetería'}
                      </Text>
                    </View>
                  )}

                  <View style={styles.orderFooter}>
                    <Text style={styles.totalLabel}>Total:</Text>
                    <Text style={styles.totalAmount}>${order.total.toFixed(2)}</Text>
                  </View>

                  {order.status === 'completado' && (
                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => handleDeleteOrder(order.id, order.status)}
                    >
                      <Trash2 size={18} color={StudentColors.error} />
                      <Text style={styles.deleteButtonText}>Eliminar del historial</Text>
                    </TouchableOpacity>
                  )}
                </View>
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
    padding: 16,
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
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 28,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: StudentColors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: StudentColors.text,
    marginBottom: 6,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: StudentColors.textSecondary,
    fontWeight: '500',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  lottieAnimation: {
    width: 200,
    height: 200,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '700',
    color: StudentColors.text,
    marginTop: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: StudentColors.textSecondary,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 20,
  },
  ordersList: {
    gap: 16,
  },
  orderCard: {
    backgroundColor: StudentColors.background,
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
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  orderHeaderLeft: {
    flex: 1,
  },
  orderId: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 4,
  },
  cafeteriaName: {
    fontSize: 14,
    color: '#666',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  itemsContainer: {
    marginBottom: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  orderItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  itemName: {
    fontSize: 14,
    color: Colors.light.text,
    flex: 1,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
  },
  deliveryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F0F8FF',
    borderRadius: 8,
    marginBottom: 12,
  },
  deliveryText: {
    fontSize: 14,
    color: Colors.light.text,
    fontWeight: '500',
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: StudentColors.primary,
  },
  filtersContainer: {
    marginBottom: 16,
    gap: 12,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: StudentColors.background,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowColor: StudentColors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: StudentColors.border,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.light.text,
    paddingVertical: 4,
  },
  filterRow: {
    marginTop: 4,
  },
  filterScroll: {
    maxHeight: 50,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F0F0F0',
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  filterChipActive: {
    backgroundColor: StudentColors.primary,
    borderColor: StudentColors.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
  },
  filterChipTextActive: {
    color: StudentColors.background,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: StudentColors.error + '10',
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: StudentColors.error,
    gap: 6,
  },
  deleteButtonText: {
    color: StudentColors.error,
    fontSize: 14,
    fontWeight: '600',
  },
});