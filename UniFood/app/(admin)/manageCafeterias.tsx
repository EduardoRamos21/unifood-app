import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Modal,
  Alert,
  RefreshControl,
  Image,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Colors } from '../../constants/theme';
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
} from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../../firebaseConfig';

interface Cafeteria {
  id: string;
  nombre: string;
  logo?: string;
  descripcion?: string;
  horario?: string;
}

export default function ManageCafeteriasScreen() {
  const [cafeterias, setCafeterias] = useState<Cafeteria[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCafeteria, setEditingCafeteria] = useState<Cafeteria | null>(null);
  const [uploading, setUploading] = useState(false);

  // Form state
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [horario, setHorario] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);

  useEffect(() => {
    fetchCafeterias();
  }, []);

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
      Alert.alert('Error', 'No se pudieron cargar las cafeterías');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const requestImagePickerPermission = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permiso requerido',
        'Se necesita permiso para acceder a las imágenes'
      );
      return false;
    }
    return true;
  };

  const pickImage = async () => {
    const hasPermission = await requestImagePickerPermission();
    if (!hasPermission) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      // Guardar tanto la URI como el asset completo para web
      setImageUri(result.assets[0].uri);
      setSelectedImage(result.assets[0].uri);
      // Guardar el asset para usarlo en upload
      if (Platform.OS === 'web' && result.assets[0]) {
        // En web, podemos necesitar el asset completo
        (global as any).__lastImageAsset = result.assets[0];
      }
    }
  };

  const uploadImage = async (cafeteriaId: string): Promise<string | null> => {
    if (!imageUri) return null;

    try {
      let blob: Blob;
      
      // Intentar convertir URI a blob
      try {
        const response = await fetch(imageUri);
        blob = await response.blob();
      } catch (fetchError) {
        // Si fetch falla (problemas de CORS en web), intentar alternativa
        if (Platform.OS === 'web') {
          // En web, usar el asset guardado si está disponible
          const lastAsset = (global as any).__lastImageAsset;
          if (lastAsset && lastAsset.uri === imageUri) {
            // Intentar usar fetch con el URI del asset
            const res = await fetch(lastAsset.uri);
            blob = await res.blob();
          } else {
            throw new Error('No se pudo convertir la imagen. Intenta con otra imagen.');
          }
        } else {
          throw fetchError;
        }
      }

      const imageRef = ref(storage, `cafeterias/${cafeteriaId}/logo.jpg`);
      
      await uploadBytes(imageRef, blob);
      const downloadURL = await getDownloadURL(imageRef);
      return downloadURL;
    } catch (error: any) {
      console.error('Error al subir imagen:', error);
      
      // Detectar error de CORS específicamente
      if (error?.message?.includes('CORS') || error?.code === 'storage/unauthorized' || error?.message?.includes('blocked by CORS')) {
        Alert.alert(
          'Error de CORS',
          'Para subir imágenes desde web, necesitas configurar CORS en Firebase Storage.\n\n' +
          'Ejecuta el script: scripts\\configurar-cors.ps1\n\n' +
          'O sigue las instrucciones en: CORREGIR_CORS_FIREBASE.md',
          [{ text: 'OK' }]
        );
      } else {
        const errorMessage = error.message || 'No se pudo subir la imagen. Verifica que la imagen sea válida y vuelve a intentar.';
        Alert.alert('Error', errorMessage);
      }
      return null;
    }
  };

  const handleSave = async () => {
    if (!nombre.trim()) {
      Alert.alert('Error', 'El nombre es obligatorio');
      return;
    }

    setUploading(true);

    try {
      const cafeteriaData: Omit<Cafeteria, 'id'> = {
        nombre: nombre.trim(),
        descripcion: descripcion.trim() || undefined,
        horario: horario.trim() || undefined,
      };

      if (editingCafeteria) {
        // Actualizar cafetería existente
        const cafeteriaRef = doc(db, 'cafeterias', editingCafeteria.id);

        let logo = editingCafeteria.logo;

        // Si hay una nueva imagen, subirla
        if (imageUri && imageUri !== editingCafeteria.logo) {
          const url = await uploadImage(editingCafeteria.id);
          if (url) {
            logo = url;
          }
        }

        await updateDoc(cafeteriaRef, {
          ...cafeteriaData,
          logo: logo || null,
        });
      } else {
        // Crear nueva cafetería
        const cafeteriasRef = collection(db, 'cafeterias');
        const newDocRef = doc(cafeteriasRef);
        const cafeteriaId = newDocRef.id;

        let logo: string | undefined = undefined;

        // Si hay una imagen, subirla
        if (imageUri) {
          const url = await uploadImage(cafeteriaId);
          if (url) {
            logo = url;
          }
        }

        await addDoc(cafeteriasRef, {
          ...cafeteriaData,
          logo: logo || null,
        });
      }

      resetForm();
      setModalVisible(false);
      fetchCafeterias();
      Alert.alert('Éxito', editingCafeteria ? 'Cafetería actualizada' : 'Cafetería creada');
    } catch (error) {
      console.error('Error al guardar cafetería:', error);
      Alert.alert('Error', 'No se pudo guardar la cafetería');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = (cafeteria: Cafeteria) => {
    Alert.alert(
      'Eliminar cafetería',
      `¿Estás seguro de eliminar "${cafeteria.nombre}"? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              const cafeteriaRef = doc(db, 'cafeterias', cafeteria.id);
              await deleteDoc(cafeteriaRef);
              fetchCafeterias();
              Alert.alert('Éxito', 'Cafetería eliminada');
            } catch (error) {
              console.error('Error al eliminar cafetería:', error);
              Alert.alert('Error', 'No se pudo eliminar la cafetería');
            }
          },
        },
      ]
    );
  };

  const handleEdit = (cafeteria: Cafeteria) => {
    setEditingCafeteria(cafeteria);
    setNombre(cafeteria.nombre);
    setDescripcion(cafeteria.descripcion || '');
    setHorario(cafeteria.horario || '');
    setImageUri(cafeteria.logo || null);
    setSelectedImage(cafeteria.logo || null);
    setModalVisible(true);
  };

  const resetForm = () => {
    setEditingCafeteria(null);
    setNombre('');
    setDescripcion('');
    setHorario('');
    setImageUri(null);
    setSelectedImage(null);
  };

  const handleCloseModal = () => {
    if (!uploading) {
      resetForm();
      setModalVisible(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchCafeterias();
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.loadingText}>Cargando cafeterías...</Text>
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
          <Text style={styles.title}>Gestionar Cafeterías</Text>
          <Text style={styles.subtitle}>
            {cafeterias.length} cafetería{cafeterias.length !== 1 ? 's' : ''} registrada
            {cafeterias.length !== 1 ? 's' : ''}
          </Text>
        </View>

        {cafeterias.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="restaurant-outline" size={64} color="#999" />
            <Text style={styles.emptyText}>No hay cafeterías registradas</Text>
            <Text style={styles.emptySubtext}>
              Agrega una cafetería para comenzar
            </Text>
          </View>
        ) : (
          <View style={styles.cafeteriasList}>
            {cafeterias.map((cafeteria) => (
              <View key={cafeteria.id} style={styles.cafeteriaCard}>
                {cafeteria.logo ? (
                  <Image
                    source={{ uri: cafeteria.logo }}
                    style={styles.logo}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.logoPlaceholder}>
                    <Ionicons name="restaurant" size={32} color="#999" />
                  </View>
                )}
                <View style={styles.cafeteriaInfo}>
                  <Text style={styles.cafeteriaName}>{cafeteria.nombre}</Text>
                  {cafeteria.descripcion && (
                    <Text style={styles.cafeteriaDesc} numberOfLines={2}>
                      {cafeteria.descripcion}
                    </Text>
                  )}
                  {cafeteria.horario && (
                    <View style={styles.horarioContainer}>
                      <Ionicons name="time-outline" size={14} color="#666" />
                      <Text style={styles.horarioText}>{cafeteria.horario}</Text>
                    </View>
                  )}
                </View>
                <View style={styles.cafeteriaActions}>
                  <TouchableOpacity
                    style={styles.editButton}
                    onPress={() => handleEdit(cafeteria)}
                  >
                    <Ionicons name="create-outline" size={20} color={Colors.light.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDelete(cafeteria)}
                  >
                    <Ionicons name="trash-outline" size={20} color={Colors.light.error} />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <TouchableOpacity
        style={styles.fab}
        onPress={() => {
          resetForm();
          setModalVisible(true);
        }}
      >
        <Ionicons name="add" size={28} color={Colors.light.white} />
      </TouchableOpacity>

      {/* Modal de crear/editar */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCloseModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {editingCafeteria ? 'Editar Cafetería' : 'Nueva Cafetería'}
                </Text>
                <TouchableOpacity onPress={handleCloseModal} disabled={uploading}>
                  <Ionicons name="close" size={28} color={Colors.light.text} />
                </TouchableOpacity>
              </View>

              <ScrollView
                contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
              <TouchableOpacity
                style={styles.imagePicker}
                onPress={pickImage}
                disabled={uploading}
              >
                {selectedImage ? (
                  <Image source={{ uri: selectedImage }} style={styles.previewImage} />
                ) : (
                  <View style={styles.imagePlaceholder}>
                    <Ionicons name="camera-outline" size={48} color="#999" />
                    <Text style={styles.imagePlaceholderText}>Agregar logo</Text>
                  </View>
                )}
              </TouchableOpacity>

              <Text style={styles.label}>Nombre *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: Cafetería Central"
                value={nombre}
                onChangeText={setNombre}
                editable={!uploading}
              />

              <Text style={styles.label}>Descripción</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Descripción de la cafetería (opcional)"
                value={descripcion}
                onChangeText={setDescripcion}
                multiline
                numberOfLines={3}
                editable={!uploading}
              />

              <Text style={styles.label}>Horario</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: Lun-Vie 8:00 - 18:00"
                value={horario}
                onChangeText={setHorario}
                editable={!uploading}
              />

              <TouchableOpacity
                style={[styles.saveButton, uploading && styles.saveButtonDisabled]}
                onPress={handleSave}
                disabled={uploading}
              >
                {uploading ? (
                  <ActivityIndicator color={Colors.light.white} />
                ) : (
                  <Text style={styles.saveButtonText}>
                    {editingCafeteria ? 'Actualizar' : 'Crear'}
                  </Text>
                )}
              </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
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
    paddingBottom: 80,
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
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  cafeteriasList: {
    gap: 16,
  },
  cafeteriaCard: {
    flexDirection: 'row',
    backgroundColor: Colors.light.white,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  logo: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  logoPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  cafeteriaInfo: {
    flex: 1,
  },
  cafeteriaName: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 4,
  },
  cafeteriaDesc: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  horarioContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  horarioText: {
    fontSize: 12,
    color: '#666',
  },
  cafeteriaActions: {
    flexDirection: 'column',
    justifyContent: 'center',
    paddingLeft: 8,
    gap: 8,
  },
  editButton: {
    padding: 8,
  },
  deleteButton: {
    padding: 8,
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: Colors.light.primary,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  modalKeyboardView: {
    flex: 1,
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
    maxHeight: '90%',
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
    flex: 1,
  },
  modalScrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  imagePicker: {
    marginBottom: 20,
  },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
  },
  imagePlaceholder: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderStyle: 'dashed',
  },
  imagePlaceholderText: {
    marginTop: 8,
    fontSize: 14,
    color: '#999',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    padding: 16,
    fontSize: 16,
    color: Colors.light.text,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: Colors.light.primary,
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: Colors.light.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
});

