import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  TextInput,
  Modal,
  Alert,
  RefreshControl,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import * as ImagePicker from 'expo-image-picker';
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../firebaseConfig';
import { Ionicons } from '@expo/vector-icons';

interface Product {
  id: string;
  nombre: string;
  descripcion?: string;
  precio: number;
  imagenUrl?: string;
  disponible: boolean;
}

export default function CafeteriaMenuScreen() {
  const { user, userData } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [uploading, setUploading] = useState(false);

  // Form state
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [precio, setPrecio] = useState('');
  const [disponible, setDisponible] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);

  useEffect(() => {
    if (userData?.cafeteriaId) {
      fetchProducts();
    }
  }, [userData?.cafeteriaId]);

  const fetchProducts = async () => {
    if (!userData?.cafeteriaId) return;

    try {
      const productsRef = collection(
        db,
        'cafeterias',
        userData.cafeteriaId,
        'products'
      );
      const snapshot = await getDocs(productsRef);
      const productsData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Product[];
      setProducts(productsData);
    } catch (error) {
      console.error('Error al cargar productos:', error);
      Alert.alert('Error', 'No se pudieron cargar los productos');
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
      setImageUri(result.assets[0].uri);
      setSelectedImage(result.assets[0].uri);
      // Guardar el asset para usarlo en upload (especialmente en web)
      if (Platform.OS === 'web') {
        (global as any).__lastImageAsset = result.assets[0];
      }
    }
  };

  const uploadImage = async (productId: string): Promise<string | null> => {
    if (!imageUri || !userData?.cafeteriaId) return null;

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

      const imageRef = ref(
        storage,
        `cafeterias/${userData.cafeteriaId}/products/${productId}.jpg`
      );
      
      await uploadBytes(imageRef, blob);
      const downloadURL = await getDownloadURL(imageRef);
      return downloadURL;
    } catch (error: any) {
      console.error('Error al subir imagen:', error);
      
      // Detectar error de CORS específicamente
      if (error?.message?.includes('CORS') || error?.code === 'storage/unauthorized') {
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
    if (!userData?.cafeteriaId) {
      Alert.alert('Error', 'No tienes una cafetería asignada');
      return;
    }

    if (!nombre.trim() || !precio.trim()) {
      Alert.alert('Error', 'Completa todos los campos obligatorios');
      return;
    }

    const precioNum = parseFloat(precio);
    if (isNaN(precioNum) || precioNum <= 0) {
      Alert.alert('Error', 'Ingresa un precio válido');
      return;
    }

    setUploading(true);

    try {
      const productData: Omit<Product, 'id'> = {
        nombre: nombre.trim(),
        descripcion: descripcion.trim() || undefined,
        precio: precioNum,
        disponible,
      };

      if (editingProduct) {
        // Actualizar producto existente
        const productRef = doc(
          db,
          'cafeterias',
          userData.cafeteriaId,
          'products',
          editingProduct.id
        );

        let imagenUrl = editingProduct.imagenUrl;

        // Si hay una nueva imagen, subirla
        if (imageUri && imageUri !== editingProduct.imagenUrl) {
          const url = await uploadImage(editingProduct.id);
          if (url) {
            imagenUrl = url;
          }
        }

        await updateDoc(productRef, {
          ...productData,
          imagenUrl: imagenUrl || null,
        });
      } else {
        // Crear nuevo producto
        const productsRef = collection(
          db,
          'cafeterias',
          userData.cafeteriaId,
          'products'
        );
        const newDocRef = doc(productsRef);
        const productId = newDocRef.id;

        let imagenUrl: string | undefined = undefined;

        // Si hay una imagen, subirla
        if (imageUri) {
          const url = await uploadImage(productId);
          if (url) {
            imagenUrl = url;
          }
        }

        await addDoc(productsRef, {
          ...productData,
          imagenUrl: imagenUrl || null,
        });
      }

      resetForm();
      setModalVisible(false);
      fetchProducts();
      Alert.alert('Éxito', editingProduct ? 'Producto actualizado' : 'Producto creado');
    } catch (error) {
      console.error('Error al guardar producto:', error);
      Alert.alert('Error', 'No se pudo guardar el producto');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = (product: Product) => {
    Alert.alert(
      'Eliminar producto',
      `¿Estás seguro de eliminar "${product.nombre}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            if (!userData?.cafeteriaId) return;

            try {
              const productRef = doc(
                db,
                'cafeterias',
                userData.cafeteriaId,
                'products',
                product.id
              );
              await deleteDoc(productRef);
              fetchProducts();
              Alert.alert('Éxito', 'Producto eliminado');
            } catch (error) {
              console.error('Error al eliminar producto:', error);
              Alert.alert('Error', 'No se pudo eliminar el producto');
            }
          },
        },
      ]
    );
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setNombre(product.nombre);
    setDescripcion(product.descripcion || '');
    setPrecio(product.precio.toString());
    setDisponible(product.disponible);
    setImageUri(product.imagenUrl || null);
    setSelectedImage(product.imagenUrl || null);
    setModalVisible(true);
  };

  const resetForm = () => {
    setEditingProduct(null);
    setNombre('');
    setDescripcion('');
    setPrecio('');
    setDisponible(true);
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
    fetchProducts();
  };

  if (!userData?.cafeteriaId) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color="#999" />
        <Text style={styles.errorText}>No tienes una cafetería asignada</Text>
        <Text style={styles.errorSubtext}>
          Contacta al administrador para que te asigne una cafetería
        </Text>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.loadingText}>Cargando productos...</Text>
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
          <Text style={styles.title}>Mi Menú</Text>
          <Text style={styles.subtitle}>Gestiona los productos de tu cafetería</Text>
        </View>

        {products.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="restaurant-outline" size={64} color="#999" />
            <Text style={styles.emptyText}>No hay productos aún</Text>
            <Text style={styles.emptySubtext}>
              Agrega productos para que aparezcan en tu menú
            </Text>
          </View>
        ) : (
          <View style={styles.productsList}>
            {products.map((product) => (
              <View key={product.id} style={styles.productCard}>
                {product.imagenUrl ? (
                  <Image
                    source={{ uri: product.imagenUrl }}
                    style={styles.productImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.productImagePlaceholder}>
                    <Ionicons name="image-outline" size={32} color="#999" />
                  </View>
                )}
                <View style={styles.productInfo}>
                  <View style={styles.productHeader}>
                    <Text style={styles.productName}>{product.nombre}</Text>
                    <View
                      style={[
                        styles.availableBadge,
                        {
                          backgroundColor: product.disponible
                            ? Colors.light.success
                            : '#999',
                        },
                      ]}
                    >
                      <Text style={styles.availableText}>
                        {product.disponible ? 'Disponible' : 'No disponible'}
                      </Text>
                    </View>
                  </View>
                  {product.descripcion && (
                    <Text style={styles.productDesc} numberOfLines={2}>
                      {product.descripcion}
                    </Text>
                  )}
                  <Text style={styles.productPrice}>${product.precio.toFixed(2)}</Text>
                </View>
                <View style={styles.productActions}>
                  <TouchableOpacity
                    style={styles.editButton}
                    onPress={() => handleEdit(product)}
                  >
                    <Ionicons name="create-outline" size={20} color={Colors.light.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDelete(product)}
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
                  {editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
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
                    <Text style={styles.imagePlaceholderText}>Agregar imagen</Text>
                  </View>
                )}
              </TouchableOpacity>

              <Text style={styles.label}>Nombre *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: Hamburguesa Clásica"
                value={nombre}
                onChangeText={setNombre}
                editable={!uploading}
              />

              <Text style={styles.label}>Descripción</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Descripción del producto (opcional)"
                value={descripcion}
                onChangeText={setDescripcion}
                multiline
                numberOfLines={3}
                editable={!uploading}
              />

              <Text style={styles.label}>Precio *</Text>
              <TextInput
                style={styles.input}
                placeholder="0.00"
                value={precio}
                onChangeText={setPrecio}
                keyboardType="decimal-pad"
                editable={!uploading}
              />

              <View style={styles.switchContainer}>
                <Text style={styles.label}>Disponible</Text>
                <TouchableOpacity
                  style={[
                    styles.switch,
                    disponible && styles.switchActive,
                  ]}
                  onPress={() => setDisponible(!disponible)}
                  disabled={uploading}
                >
                  <View
                    style={[
                      styles.switchThumb,
                      disponible && styles.switchThumbActive,
                    ]}
                  />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[styles.saveButton, uploading && styles.saveButtonDisabled]}
                onPress={handleSave}
                disabled={uploading}
              >
                {uploading ? (
                  <ActivityIndicator color={Colors.light.white} />
                ) : (
                  <Text style={styles.saveButtonText}>
                    {editingProduct ? 'Actualizar' : 'Crear'}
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
  productsList: {
    gap: 16,
  },
  productCard: {
    flexDirection: 'row',
    backgroundColor: Colors.light.white,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  productImage: {
    width: 100,
    height: 100,
  },
  productImagePlaceholder: {
    width: 100,
    height: 100,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  productInfo: {
    flex: 1,
    padding: 12,
  },
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
    flex: 1,
    marginRight: 8,
  },
  availableBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  availableText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  productDesc: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  productPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.light.primary,
  },
  productActions: {
    flexDirection: 'column',
    justifyContent: 'center',
    padding: 8,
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
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 20,
  },
  switch: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    padding: 2,
  },
  switchActive: {
    backgroundColor: Colors.light.primary,
  },
  switchThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
    alignSelf: 'flex-start',
  },
  switchThumbActive: {
    alignSelf: 'flex-end',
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

