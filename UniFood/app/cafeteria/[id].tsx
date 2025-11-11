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
import { Colors, StudentColors } from '@/constants/theme';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import { UtensilsCrossed, ArrowLeft, Plus, ShoppingCart, ImageIcon } from 'lucide-react-native';
import { useCart } from '@/contexts/CartContext';

interface Product {
  id: string;
  nombre: string;
  descripcion?: string;
  precio: number;
  imagenUrl?: string;
  disponible: boolean;
}

interface Cafeteria {
  id: string;
  nombre: string;
  logo?: string;
  descripcion?: string;
}

export default function MenuScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { addItem, getItemCount } = useCart();
  const [cafeteria, setCafeteria] = useState<Cafeteria | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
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
    if (products.length > 0) {
      products.forEach((_, index) => {
        if (!cardAnims[index]) {
          cardAnims[index] = new Animated.Value(0);
          Animated.timing(cardAnims[index], {
            toValue: 1,
            duration: 400,
            delay: index * 100,
            useNativeDriver: true,
          }).start();
        }
      });
    }
  }, [products]);

  const fetchData = async () => {
    if (!id) return;

    try {
      const cafeteriaRef = doc(db, 'cafeterias', id);
      const cafeteriaSnap = await getDoc(cafeteriaRef);
      
      if (cafeteriaSnap.exists()) {
        setCafeteria({
          id: cafeteriaSnap.id,
          ...cafeteriaSnap.data(),
        } as Cafeteria);
      }

      const productsRef = collection(db, 'cafeterias', id, 'products');
      const productsSnapshot = await getDocs(productsRef);
      const productsData = productsSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Product[];
      
      setProducts(productsData);
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleAddToCart = (product: Product) => {
    if (!cafeteria) return;

    addItem({
      id: product.id,
      name: product.nombre,
      price: product.precio,
      imageUrl: product.imagenUrl,
      cafeteriaId: id!,
      cafeteriaName: cafeteria.nombre,
    });
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.loadingText}>Cargando menú...</Text>
      </View>
    );
  }

  if (!cafeteria) {
    return (
      <View style={styles.errorContainer}>
        <UtensilsCrossed size={64} color="#999" strokeWidth={1.5} />
        <Text style={styles.errorText}>Cafetería no encontrada</Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Colores alternados para botones (sin naranja, usando paleta vibrante)
  const buttonColors = [
    StudentColors.blue,
    StudentColors.green,
    StudentColors.purple,
    StudentColors.pink,
    StudentColors.teal,
    StudentColors.yellow,
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header de la cafetería */}
        <Animated.View style={[styles.header, { opacity: fadeAnim }]}>
          <TouchableOpacity
            style={styles.backButtonHeader}
            onPress={() => router.back()}
          >
            <ArrowLeft size={24} color={StudentColors.text} />
          </TouchableOpacity>
          <View style={styles.headerContent}>
            {cafeteria.logo ? (
              <Image source={{ uri: cafeteria.logo }} style={styles.logo} />
            ) : (
              <View style={styles.logoPlaceholder}>
                <UtensilsCrossed size={36} color={StudentColors.primary} />
              </View>
            )}
            <View style={styles.headerText}>
              <Text style={styles.cafeteriaName}>{cafeteria.nombre}</Text>
              {cafeteria.descripcion && (
                <Text style={styles.cafeteriaDesc}>{cafeteria.descripcion}</Text>
              )}
            </View>
          </View>
        </Animated.View>

        {/* Lista de productos */}
        <View style={styles.productsContainer}>
          <Animated.View style={[styles.sectionHeader, { opacity: fadeAnim }]}>
            <Text style={styles.sectionTitle}>Menú</Text>
          </Animated.View>
          {products.length === 0 ? (
            <Animated.View style={[styles.emptyContainer, { opacity: fadeAnim }]}>
              <UtensilsCrossed size={64} color={StudentColors.textSecondary} strokeWidth={1.5} />
              <Text style={styles.emptyText}>No hay productos disponibles</Text>
            </Animated.View>
          ) : (
            <View style={styles.productsList}>
              {products.map((product, index) => {
                const buttonColor = buttonColors[index % buttonColors.length];
                const cardAnim = cardAnims[index] || fadeAnim;
                
                return (
                  <Animated.View
                    key={product.id}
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
                    <View style={styles.productCard}>
                      {product.imagenUrl ? (
                        <Image
                          source={{ uri: product.imagenUrl }}
                          style={styles.productImage}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.productImagePlaceholder}>
                          <ImageIcon size={32} color="#999" />
                        </View>
                      )}
                      <View style={styles.productInfo}>
                        <Text style={styles.productName}>{product.nombre}</Text>
                        {product.descripcion && (
                          <Text style={styles.productDesc} numberOfLines={2}>
                            {product.descripcion}
                          </Text>
                        )}
                        <View style={styles.productFooter}>
                          <Text style={[styles.productPrice, { color: StudentColors.primary }]}>
                            ${product.precio.toFixed(2)}
                          </Text>
                          <TouchableOpacity
                            style={[
                              styles.addButton,
                              { 
                                backgroundColor: product.disponible ? buttonColor : '#E0E0E0' 
                              },
                              !product.disponible && styles.addButtonDisabled,
                            ]}
                            onPress={() => handleAddToCart(product)}
                            disabled={!product.disponible}
                          >
                            <Plus
                              size={24}
                              color={
                                product.disponible
                                  ? StudentColors.background
                                  : '#999'
                              }
                              strokeWidth={2.5}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </Animated.View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* FAB del carrito */}
      {getItemCount() > 0 && (
        <Animated.View
          style={[
            styles.cartFAB,
            {
              opacity: fadeAnim,
              transform: [
                {
                  scale: fadeAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.8, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <TouchableOpacity
            style={styles.cartFABButton}
            onPress={() => router.push('/checkout' as any)}
            activeOpacity={0.8}
          >
            <ShoppingCart size={24} color={StudentColors.background} />
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{getItemCount()}</Text>
            </View>
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: StudentColors.backgroundLight,
  },
  scrollView: {
    flex: 1,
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
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.light.background,
    padding: 32,
  },
  errorText: {
    fontSize: 18,
    color: '#666',
    marginTop: 16,
    marginBottom: 24,
  },
  backButton: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: Colors.light.white,
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    padding: 24,
    backgroundColor: StudentColors.background,
    marginBottom: 20,
    borderRadius: 0,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: StudentColors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    position: 'relative',
  },
  backButtonHeader: {
    position: 'absolute',
    top: 24,
    left: 24,
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: StudentColors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 40,
  },
  headerText: {
    flex: 1,
    marginLeft: 16,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 12,
    marginBottom: 12,
  },
  logoPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 16,
    backgroundColor: StudentColors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cafeteriaName: {
    fontSize: 26,
    fontWeight: '800',
    color: StudentColors.text,
    marginBottom: 6,
    letterSpacing: -0.5,
  },
  cafeteriaDesc: {
    fontSize: 14,
    color: StudentColors.textSecondary,
    lineHeight: 20,
  },
  productsContainer: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: StudentColors.text,
    letterSpacing: -0.5,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    color: StudentColors.textSecondary,
    marginTop: 16,
    fontWeight: '600',
  },
  productsList: {
    gap: 16,
  },
  productCard: {
    flexDirection: 'row',
    backgroundColor: StudentColors.background,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: StudentColors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
    marginBottom: 16,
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
    justifyContent: 'space-between',
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 4,
  },
  productDesc: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productPrice: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  addButton: {
    borderRadius: 22,
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  addButtonDisabled: {
    backgroundColor: '#E0E0E0',
  },
  cartFAB: {
    position: 'absolute',
    bottom: 24,
    right: 24,
  },
  cartFABButton: {
    backgroundColor: StudentColors.primary,
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: StudentColors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 3,
    borderColor: StudentColors.background,
  },
  cartBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: StudentColors.error,
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    borderWidth: 2,
    borderColor: StudentColors.background,
  },
  cartBadgeText: {
    color: StudentColors.background,
    fontSize: 12,
    fontWeight: 'bold',
  },
});