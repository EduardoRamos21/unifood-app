import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Modal,
} from 'react-native';
import { Colors } from '../../constants/theme';
import {
  collection,
  getDocs,
  updateDoc,
  doc,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import { Ionicons } from '@expo/vector-icons';

interface Cafeteria {
  id: string;
  nombre: string;
}

interface User {
  id: string;
  nombre?: string;
  email?: string;
  telefono?: string;
  role: 'student' | 'cafeteria' | 'superadmin';
  cafeteriaId?: string;
}

export default function ManageUsersScreen() {
  const [users, setUsers] = useState<User[]>([]);
  const [cafeterias, setCafeterias] = useState<Cafeteria[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [promoteModalVisible, setPromoteModalVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedCafeteriaId, setSelectedCafeteriaId] = useState<string>('');
  const [promoting, setPromoting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Cargar usuarios
      const usersRef = collection(db, 'users');
      const usersQuery = query(usersRef, orderBy('nombre', 'asc'));
      const usersSnapshot = await getDocs(usersQuery);
      const usersData = usersSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as User[];
      setUsers(usersData);

      // Cargar cafeterías
      const cafeteriasRef = collection(db, 'cafeterias');
      const cafeteriasSnapshot = await getDocs(cafeteriasRef);
      const cafeteriasData = cafeteriasSnapshot.docs.map((doc) => ({
        id: doc.id,
        nombre: doc.data().nombre,
      })) as Cafeteria[];
      setCafeterias(cafeteriasData);
    } catch (error) {
      console.error('Error al cargar datos:', error);
      Alert.alert('Error', 'No se pudieron cargar los datos');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const getRoleBadgeColor = (role: User['role']) => {
    switch (role) {
      case 'superadmin':
        return Colors.light.primary;
      case 'cafeteria':
        return '#4ECDC4';
      case 'student':
        return '#999';
      default:
        return '#999';
    }
  };

  const getRoleText = (role: User['role']) => {
    switch (role) {
      case 'superadmin':
        return 'Administrador';
      case 'cafeteria':
        return 'Cafetería';
      case 'student':
        return 'Estudiante';
      default:
        return role;
    }
  };

  const handlePromote = (user: User) => {
    if (user.role === 'cafeteria') {
      Alert.alert('Info', 'Este usuario ya es una cafetería');
      return;
    }

    if (user.role === 'superadmin') {
      Alert.alert('Error', 'No se puede cambiar el rol de un administrador');
      return;
    }

    setSelectedUser(user);
    setSelectedCafeteriaId(user.cafeteriaId || '');
    setPromoteModalVisible(true);
  };

  const handleConfirmPromote = async () => {
    if (!selectedUser || !selectedCafeteriaId) {
      Alert.alert('Error', 'Selecciona una cafetería');
      return;
    }

    setPromoting(true);

    try {
      const userRef = doc(db, 'users', selectedUser.id);
      await updateDoc(userRef, {
        role: 'cafeteria',
        cafeteriaId: selectedCafeteriaId,
      });

      Alert.alert('Éxito', 'Usuario promovido a cafetería correctamente');
      setPromoteModalVisible(false);
      setSelectedUser(null);
      setSelectedCafeteriaId('');
      fetchData();
    } catch (error) {
      console.error('Error al promover usuario:', error);
      Alert.alert('Error', 'No se pudo promover el usuario');
    } finally {
      setPromoting(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  // Agrupar usuarios por rol
  const usersByRole = users.reduce(
    (acc, user) => {
      if (!acc[user.role]) {
        acc[user.role] = [];
      }
      acc[user.role].push(user);
      return acc;
    },
    {} as Record<User['role'], User[]>
  );

  const roleOrder: User['role'][] = ['superadmin', 'cafeteria', 'student'];

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.loadingText}>Cargando usuarios...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <Text style={styles.title}>Gestionar Usuarios</Text>
          <Text style={styles.subtitle}>
            {users.length} usuario{users.length !== 1 ? 's' : ''} registrado
            {users.length !== 1 ? 's' : ''}
          </Text>
        </View>

        {users.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={64} color="#999" />
            <Text style={styles.emptyText}>No hay usuarios registrados</Text>
          </View>
        ) : (
          <View style={styles.usersContainer}>
            {roleOrder.map((role) => {
              const roleUsers = usersByRole[role] || [];
              if (roleUsers.length === 0) return null;

              return (
                <View key={role} style={styles.roleSection}>
                  <View style={styles.roleHeader}>
                    <View
                      style={[
                        styles.roleIndicator,
                        { backgroundColor: getRoleBadgeColor(role) },
                      ]}
                    />
                    <Text style={styles.roleTitle}>{getRoleText(role)}</Text>
                    <Text style={styles.roleCount}>({roleUsers.length})</Text>
                  </View>

                  {roleUsers.map((user) => {
                    const userCafeteria = user.cafeteriaId
                      ? cafeterias.find((c) => c.id === user.cafeteriaId)
                      : null;

                    return (
                      <View key={user.id} style={styles.userCard}>
                        <View style={styles.userInfo}>
                          <View style={styles.userHeader}>
                            <Text style={styles.userName}>
                              {user.nombre || 'Sin nombre'}
                            </Text>
                            <View
                              style={[
                                styles.roleBadge,
                                { backgroundColor: getRoleBadgeColor(user.role) },
                              ]}
                            >
                              <Text style={styles.roleBadgeText}>
                                {getRoleText(user.role)}
                              </Text>
                            </View>
                          </View>
                          {user.email && (
                            <View style={styles.userDetail}>
                              <Ionicons name="mail-outline" size={16} color="#666" />
                              <Text style={styles.userDetailText}>{user.email}</Text>
                            </View>
                          )}
                          {user.telefono && (
                            <View style={styles.userDetail}>
                              <Ionicons name="call-outline" size={16} color="#666" />
                              <Text style={styles.userDetailText}>{user.telefono}</Text>
                            </View>
                          )}
                          {userCafeteria && (
                            <View style={styles.userDetail}>
                              <Ionicons name="restaurant-outline" size={16} color="#666" />
                              <Text style={styles.userDetailText}>
                                {userCafeteria.nombre}
                              </Text>
                            </View>
                          )}
                        </View>
                        {user.role === 'student' && (
                          <TouchableOpacity
                            style={styles.promoteButton}
                            onPress={() => handlePromote(user)}
                          >
                            <Ionicons
                              name="arrow-up-circle-outline"
                              size={20}
                              color={Colors.light.primary}
                            />
                            <Text style={styles.promoteButtonText}>Promover</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    );
                  })}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Modal de Promover a Cafetería */}
      <Modal
        visible={promoteModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setPromoteModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Promover a Cafetería</Text>
              <TouchableOpacity
                onPress={() => setPromoteModalVisible(false)}
                disabled={promoting}
              >
                <Ionicons name="close" size={28} color={Colors.light.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll}>
              {selectedUser && (
                <>
                  <Text style={styles.modalLabel}>Usuario:</Text>
                  <Text style={styles.modalUserInfo}>
                    {selectedUser.nombre || 'Sin nombre'}
                  </Text>
                  {selectedUser.email && (
                    <Text style={styles.modalUserEmail}>{selectedUser.email}</Text>
                  )}

                  <Text style={styles.modalLabel}>Selecciona la cafetería:</Text>
                  {cafeterias.length === 0 ? (
                    <View style={styles.emptyCafeteriasContainer}>
                      <Ionicons name="alert-circle-outline" size={32} color="#999" />
                      <Text style={styles.emptyCafeteriasText}>
                        No hay cafeterías disponibles
                      </Text>
                      <Text style={styles.emptyCafeteriasSubtext}>
                        Crea una cafetería primero en la sección "Cafeterías"
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.cafeteriasList}>
                      {cafeterias.map((cafeteria) => (
                        <TouchableOpacity
                          key={cafeteria.id}
                          style={[
                            styles.cafeteriaOption,
                            selectedCafeteriaId === cafeteria.id &&
                              styles.cafeteriaOptionSelected,
                          ]}
                          onPress={() => setSelectedCafeteriaId(cafeteria.id)}
                          disabled={promoting}
                        >
                          <Ionicons
                            name={
                              selectedCafeteriaId === cafeteria.id
                                ? 'radio-button-on'
                                : 'radio-button-off'
                            }
                            size={24}
                            color={
                              selectedCafeteriaId === cafeteria.id
                                ? Colors.light.primary
                                : '#999'
                            }
                          />
                          <Text
                            style={[
                              styles.cafeteriaOptionText,
                              selectedCafeteriaId === cafeteria.id &&
                                styles.cafeteriaOptionTextSelected,
                            ]}
                          >
                            {cafeteria.nombre}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}

                  <TouchableOpacity
                    style={[
                      styles.confirmButton,
                      (!selectedCafeteriaId || promoting) &&
                        styles.confirmButtonDisabled,
                    ]}
                    onPress={handleConfirmPromote}
                    disabled={!selectedCafeteriaId || promoting}
                  >
                    {promoting ? (
                      <ActivityIndicator color={Colors.light.white} />
                    ) : (
                      <Text style={styles.confirmButtonText}>Confirmar</Text>
                    )}
                  </TouchableOpacity>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  scrollView: {
    flex: 1,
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
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.light.text,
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
  usersContainer: {
    gap: 24,
  },
  roleSection: {
    marginBottom: 8,
  },
  roleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  roleIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  roleTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginRight: 8,
  },
  roleCount: {
    fontSize: 14,
    color: '#666',
  },
  userCard: {
    flexDirection: 'row',
    backgroundColor: Colors.light.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    alignItems: 'center',
  },
  userInfo: {
    flex: 1,
  },
  userHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
    flex: 1,
  },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  roleBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  userDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  userDetailText: {
    fontSize: 14,
    color: '#666',
  },
  promoteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  promoteButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.light.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.light.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.light.text,
  },
  modalScroll: {
    padding: 20,
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 8,
    marginTop: 12,
  },
  modalUserInfo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginBottom: 4,
  },
  modalUserEmail: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  emptyCafeteriasContainer: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyCafeteriasText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginTop: 12,
  },
  emptyCafeteriasSubtext: {
    fontSize: 12,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
  cafeteriasList: {
    gap: 12,
    marginBottom: 20,
  },
  cafeteriaOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F0F0',
    borderRadius: 10,
    padding: 16,
    gap: 12,
  },
  cafeteriaOptionSelected: {
    backgroundColor: '#FF6B3520',
    borderWidth: 2,
    borderColor: Colors.light.primary,
  },
  cafeteriaOptionText: {
    fontSize: 16,
    color: Colors.light.text,
  },
  cafeteriaOptionTextSelected: {
    fontWeight: '600',
    color: Colors.light.primary,
  },
  confirmButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  confirmButtonDisabled: {
    opacity: 0.5,
  },
  confirmButtonText: {
    color: Colors.light.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
});

