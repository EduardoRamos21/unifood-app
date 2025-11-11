import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  TextInput,
} from 'react-native';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import {
  collection,
  query,
  where,
  onSnapshot,
  orderBy,
  updateDoc,
  deleteDoc,
  doc,
} from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import { Ionicons } from '@expo/vector-icons';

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
      return '#FFA500';
    case 'recibido':
      return '#4ECDC4';
    case 'en_preparacion':
      return '#2196F3';
    case 'listo':
      return '#34C759';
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
      return 'Listo';
    case 'completado':
      return 'Completado';
    default:
      return status;
  }
};

const getNextStatus = (currentStatus: Order['status']): Order['status'] | null => {
  switch (currentStatus) {
    case 'pendiente':
      return 'recibido';
    case 'recibido':
      return 'en_preparacion';
    case 'en_preparacion':
      return 'listo';
    case 'listo':
      return 'completado';
    default:
      return null;
  }
};

const getNextStatusText = (currentStatus: Order['status']): string => {
  const next = getNextStatus(currentStatus);
  switch (next) {
    case 'recibido':
      return 'Marcar como Recibido';
    case 'en_preparacion':
      return 'Comenzar Preparación';
    case 'listo':
      return 'Marcar como Listo';
    case 'completado':
      return 'Marcar como Completado';
    default:
      return '';
  }
};

export default function CafeteriaPedidosScreen() {
  const { user, userData } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [filterStatus, setFilterStatus] = useState<Order['status'] | 'todos'>('todos');
  const [filterDate, setFilterDate] = useState<'todos' | 'hoy' | 'semana' | 'mes'>('todos');

  useEffect(() => {
    if (!user || !userData?.cafeteriaId) return;

    const ordersRef = collection(db, 'orders');
    // Usar query sin orderBy para evitar el error de índice
    // Ordenaremos manualmente en memoria
    const q = query(ordersRef, where('cafeteriaId', '==', userData.cafeteriaId));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const ordersData = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Order[];
        
        // Ordenar manualmente por timestamp (más reciente primero)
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
          
          return bTime - aTime; // Descendente (más reciente primero)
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
  }, [user, userData]);

  const handleUpdateStatus = async (orderId: string, currentStatus: Order['status']) => {
    const nextStatus = getNextStatus(currentStatus);
    if (!nextStatus) return;

    setUpdatingStatus(orderId);
    try {
      const orderRef = doc(db, 'orders', orderId);
      await updateDoc(orderRef, {
        status: nextStatus,
      });
    } catch (error) {
      console.error('Error al actualizar estado:', error);
      Alert.alert('Error', 'No se pudo actualizar el estado del pedido');
    } finally {
      setUpdatingStatus(null);
    }
  };

  const handleConfirmDelivery = async (orderId: string) => {
    Alert.alert(
      'Confirmar Entrega',
      '¿Confirmas que el pedido fue entregado correctamente?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Confirmar',
          onPress: async () => {
            setUpdatingStatus(orderId);
            try {
              const orderRef = doc(db, 'orders', orderId);
              await updateDoc(orderRef, {
                entregado: true,
                status: 'completado',
              });
              Alert.alert('Éxito', 'Pedido marcado como entregado y completado');
            } catch (error) {
              console.error('Error al confirmar entrega:', error);
              Alert.alert('Error', 'No se pudo confirmar la entrega');
            } finally {
              setUpdatingStatus(null);
            }
          },
        },
      ]
    );
  };

  const onRefresh = () => {
    setRefreshing(true);
    // La actualización se maneja automáticamente por onSnapshot
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.loadingText}>Cargando pedidos...</Text>
      </View>
    );
  }

  if (!userData?.cafeteriaId) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color="#999" />
        <Text style={styles.errorText}>
          No tienes una cafetería asignada
        </Text>
        <Text style={styles.errorSubtext}>
          Contacta al administrador para que te asigne una cafetería
        </Text>
      </View>
    );
  }

  // Filtrar y buscar pedidos
  const filteredOrders = orders.filter((order) => {
    // Filtro por estado
    if (filterStatus !== 'todos' && order.status !== filterStatus) {
      return false;
    }

    // Filtro por fecha
    if (filterDate !== 'todos') {
      const orderDate = order.timestamp?.toMillis?.() || new Date(order.createdAt || 0).getTime();
      const now = Date.now();
      const daysDiff = (now - orderDate) / (1000 * 60 * 60 * 24);

      if (filterDate === 'hoy' && daysDiff >= 1) return false;
      if (filterDate === 'semana' && daysDiff >= 7) return false;
      if (filterDate === 'mes' && daysDiff >= 30) return false;
    }

    // Búsqueda por texto
    if (searchText.trim()) {
      const searchLower = searchText.toLowerCase();
      const matchesId = order.id.toLowerCase().includes(searchLower);
      const matchesItems = order.items.some((item) =>
        item.name.toLowerCase().includes(searchLower)
      );
      const matchesSalon = order.salon?.toLowerCase().includes(searchLower);
      return matchesId || matchesItems || matchesSalon;
    }

    return true;
  });

  // Agrupar pedidos filtrados por estado
  const ordersByStatus = filteredOrders.reduce(
    (acc, order) => {
      if (!acc[order.status]) {
        acc[order.status] = [];
      }
      acc[order.status].push(order);
      return acc;
    },
    {} as Record<Order['status'], Order[]>
  );

  const statusOrder: Order['status'][] = [
    'pendiente',
    'recibido',
    'en_preparacion',
    'listo',
    'completado',
  ];

  const handleDeleteOrder = async (orderId: string) => {
    Alert.alert(
      'Eliminar Pedido',
      '¿Estás seguro de que deseas eliminar este pedido? Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'orders', orderId));
              Alert.alert('Éxito', 'Pedido eliminado correctamente');
            } catch (error) {
              console.error('Error al eliminar pedido:', error);
              Alert.alert('Error', 'No se pudo eliminar el pedido');
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <Ionicons name="receipt" size={48} color={Colors.light.primary} />
        <Text style={styles.title}>Pedidos</Text>
        <Text style={styles.subtitle}>Gestiona los pedidos de tu cafetería</Text>
      </View>

      {/* Barra de búsqueda y filtros */}
      <View style={styles.filtersContainer}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar por ID, producto o salón..."
            value={searchText}
            onChangeText={setSearchText}
            placeholderTextColor="#999"
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <Ionicons name="close-circle" size={20} color="#999" />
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
            {statusOrder.map((status) => (
              <TouchableOpacity
                key={status}
                style={[styles.filterChip, filterStatus === status && styles.filterChipActive]}
                onPress={() => setFilterStatus(status)}
              >
                <Text style={[styles.filterChipText, filterStatus === status && styles.filterChipTextActive]}>
                  {getStatusText(status)}
                </Text>
              </TouchableOpacity>
            ))}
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
      </View>

      {orders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="receipt-outline" size={64} color="#999" />
          <Text style={styles.emptyText}>No hay pedidos aún</Text>
          <Text style={styles.emptySubtext}>
            Los pedidos aparecerán aquí cuando los estudiantes realicen órdenes
          </Text>
        </View>
      ) : filteredOrders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="search-outline" size={64} color="#999" />
          <Text style={styles.emptyText}>No se encontraron pedidos</Text>
          <Text style={styles.emptySubtext}>
            Intenta ajustar los filtros o la búsqueda
          </Text>
        </View>
      ) : (
        <View style={styles.ordersContainer}>
          {statusOrder.map((status) => {
            const statusOrders = ordersByStatus[status] || [];
            if (statusOrders.length === 0) return null;

            return (
              <View key={status} style={styles.statusSection}>
                <View style={styles.statusHeader}>
                  <View
                    style={[
                      styles.statusIndicator,
                      { backgroundColor: getStatusColor(status) },
                    ]}
                  />
                  <Text style={styles.statusTitle}>{getStatusText(status)}</Text>
                  <Text style={styles.statusCount}>({statusOrders.length})</Text>
                </View>

                {statusOrders.map((order) => (
                  <View key={order.id} style={styles.orderCard}>
                    <View style={styles.orderHeader}>
                      <View style={styles.orderHeaderLeft}>
                        <Text style={styles.orderId}>
                          Pedido #{order.id.slice(0, 8)}
                        </Text>
                        <Text style={styles.orderTime}>
                          {order.createdAt
                            ? new Date(order.createdAt).toLocaleString('es-MX', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'Sin fecha'}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.statusBadge,
                          { backgroundColor: getStatusColor(order.status) },
                        ]}
                      >
                        <Text style={styles.statusBadgeText}>
                          {getStatusText(order.status)}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.itemsContainer}>
                      {order.items.map((item, index) => (
                        <View key={index} style={styles.orderItem}>
                          <Text style={styles.itemName}>
                            {item.quantity}x {item.name}
                          </Text>
                          <Text style={styles.itemPrice}>
                            ${(item.price * item.quantity).toFixed(2)}
                          </Text>
                        </View>
                      ))}
                    </View>

                    {/* Información de entrega */}
                    {(order.tipoEntrega === 'aula' || order.tipoEntrega === 'cafeteria') && (
                      <View style={styles.deliveryInfo}>
                        <Ionicons
                          name={order.tipoEntrega === 'aula' ? 'school-outline' : 'restaurant-outline'}
                          size={16}
                          color={Colors.light.primary}
                        />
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

                    {getNextStatus(order.status) && (
                      <TouchableOpacity
                        style={[
                          styles.updateButton,
                          updatingStatus === order.id && styles.updateButtonDisabled,
                        ]}
                        onPress={() => handleUpdateStatus(order.id, order.status)}
                        disabled={updatingStatus === order.id}
                      >
                        {updatingStatus === order.id ? (
                          <ActivityIndicator color={Colors.light.white} size="small" />
                        ) : (
                          <>
                            <Ionicons
                              name="checkmark-circle"
                              size={20}
                              color={Colors.light.white}
                            />
                            <Text style={styles.updateButtonText}>
                              {getNextStatusText(order.status)}
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>
                    )}

                    {/* Botón de confirmación de entrega cuando está listo */}
                    {order.status === 'listo' && !order.entregado && (
                      <TouchableOpacity
                        style={[
                          styles.deliveryConfirmButton,
                          updatingStatus === order.id && styles.updateButtonDisabled,
                        ]}
                        onPress={() => handleConfirmDelivery(order.id)}
                        disabled={updatingStatus === order.id}
                      >
                        {updatingStatus === order.id ? (
                          <ActivityIndicator color={Colors.light.white} size="small" />
                        ) : (
                          <>
                            <Ionicons
                              name="checkmark-done-circle"
                              size={20}
                              color={Colors.light.white}
                            />
                            <Text style={styles.updateButtonText}>
                              Confirmar Entrega
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>
                    )}

                    {/* Botón de eliminar (solo para pedidos completados) */}
                    {order.status === 'completado' && (
                      <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => handleDeleteOrder(order.id)}
                      >
                        <Ionicons name="trash-outline" size={18} color={Colors.light.error || '#FF3B30'} />
                        <Text style={styles.deleteButtonText}>Eliminar</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </View>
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
    backgroundColor: Colors.light.background,
  },
  contentContainer: {
    padding: 16,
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
  },
  header: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 24,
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
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  ordersContainer: {
    gap: 24,
  },
  statusSection: {
    marginBottom: 8,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginRight: 8,
  },
  statusCount: {
    fontSize: 14,
    color: '#666',
  },
  orderCard: {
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
  orderTime: {
    fontSize: 12,
    color: '#666',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusBadgeText: {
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
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    marginBottom: 12,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.light.primary,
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
  updateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.primary,
    borderRadius: 8,
    padding: 12,
    gap: 8,
    marginTop: 12,
  },
  deliveryConfirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.success || '#34C759',
    borderRadius: 8,
    padding: 12,
    gap: 8,
    marginTop: 8,
  },
  updateButtonDisabled: {
    opacity: 0.7,
  },
  updateButtonText: {
    color: Colors.light.white,
    fontSize: 14,
    fontWeight: '600',
  },
  filtersContainer: {
    marginBottom: 16,
    gap: 12,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.white,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 8,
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
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
  },
  filterChipTextActive: {
    color: Colors.light.white,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF5F5',
    borderRadius: 8,
    padding: 10,
    marginTop: 8,
    borderWidth: 1,
    borderColor: Colors.light.error || '#FF3B30',
    gap: 6,
  },
  deleteButtonText: {
    color: Colors.light.error || '#FF3B30',
    fontSize: 14,
    fontWeight: '600',
  },
});

