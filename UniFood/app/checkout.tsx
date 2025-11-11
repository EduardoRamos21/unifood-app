import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/theme';
import { useRouter } from 'expo-router';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { Ionicons } from '@expo/vector-icons';

export default function CheckoutScreen() {
  const router = useRouter();
  const { items, getTotal, clearCart, updateQuantity, removeItem } = useCart();
  const { user } = useAuth();
  const [isProcessing, setIsProcessing] = useState(false);
  const [tipoEntrega, setTipoEntrega] = useState<'cafeteria' | 'aula'>('cafeteria');
  const [salon, setSalon] = useState('');

  // Agrupar items por cafetería
  const itemsByCafeteria = items.reduce((acc, item) => {
    if (!acc[item.cafeteriaId]) {
      acc[item.cafeteriaId] = {
        cafeteriaId: item.cafeteriaId,
        cafeteriaName: item.cafeteriaName,
        items: [],
        total: 0,
      };
    }
    acc[item.cafeteriaId].items.push(item);
    acc[item.cafeteriaId].total += item.price * item.quantity;
    return acc;
  }, {} as Record<string, { cafeteriaId: string; cafeteriaName: string; items: typeof items; total: number }>);

  const handlePlaceOrder = async () => {
    if (!user) {
      Alert.alert('Error', 'Debes iniciar sesión para realizar un pedido');
      return;
    }

    if (items.length === 0) {
      Alert.alert('Error', 'El carrito está vacío');
      return;
    }

    // Validar que si es entrega en aula, se especifique el salón
    if (tipoEntrega === 'aula' && !salon.trim()) {
      Alert.alert('Error', 'Por favor, especifica el salón para la entrega');
      return;
    }

    setIsProcessing(true);

    try {
      // Crear un pedido por cada cafetería
      const orderPromises = Object.values(itemsByCafeteria).map((cafeteriaGroup) => {
        const orderData = {
          studentId: user.uid,
          cafeteriaId: cafeteriaGroup.cafeteriaId,
          cafeteriaName: cafeteriaGroup.cafeteriaName,
          items: cafeteriaGroup.items.map((item) => ({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
          })),
          total: cafeteriaGroup.total,
          status: 'pendiente' as const,
          tipoEntrega: tipoEntrega,
          salon: tipoEntrega === 'aula' ? salon.trim() : null,
          entregado: false, // Para verificación de entrega
          timestamp: serverTimestamp(),
          createdAt: new Date().toISOString(),
        };

        return addDoc(collection(db, 'orders'), orderData);
      });

      await Promise.all(orderPromises);

      clearCart();
      Alert.alert(
        '¡Pedido realizado!',
        tipoEntrega === 'cafeteria' 
          ? 'Tu pedido ha sido enviado. Recógelo en la cafetería cuando esté listo.'
          : `Tu pedido será entregado en el salón ${salon.trim()}. Recibirás una notificación cuando esté en camino.`,
        [
          {
            text: 'OK',
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      console.error('Error al realizar el pedido:', error);
      Alert.alert('Error', 'No se pudo realizar el pedido. Intenta de nuevo.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (items.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="cart-outline" size={64} color="#999" />
        <Text style={styles.emptyText}>Tu carrito está vacío</Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Continuar comprando</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const total = getTotal();

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={styles.contentContainer}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
        <Text style={styles.title}>Revisa tu pedido</Text>

        {Object.values(itemsByCafeteria).map((cafeteriaGroup, index) => (
          <View key={index} style={styles.cafeteriaSection}>
            <Text style={styles.cafeteriaName}>{cafeteriaGroup.cafeteriaName}</Text>
            
            <View style={styles.itemsList}>
              {cafeteriaGroup.items.map((item) => (
                <View key={item.id} style={styles.orderItem}>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    <Text style={styles.itemPrice}>
                      ${item.price.toFixed(2)} c/u
                    </Text>
                  </View>
                  <View style={styles.quantityControls}>
                    <TouchableOpacity
                      style={styles.quantityButton}
                      onPress={() => updateQuantity(item.id, item.quantity - 1)}
                    >
                      <Ionicons name="remove" size={20} color={Colors.light.primary} />
                    </TouchableOpacity>
                    <Text style={styles.quantityText}>{item.quantity}</Text>
                    <TouchableOpacity
                      style={styles.quantityButton}
                      onPress={() => updateQuantity(item.id, item.quantity + 1)}
                    >
                      <Ionicons name="add" size={20} color={Colors.light.primary} />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.itemTotal}>
                    ${(item.price * item.quantity).toFixed(2)}
                  </Text>
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => removeItem(item.id)}
                  >
                    <Ionicons name="trash-outline" size={20} color={Colors.light.error} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>

            <View style={styles.cafeteriaTotal}>
              <Text style={styles.cafeteriaTotalLabel}>Subtotal:</Text>
              <Text style={styles.cafeteriaTotalAmount}>
                ${cafeteriaGroup.total.toFixed(2)}
              </Text>
            </View>
          </View>
        ))}

        {/* Selección de tipo de entrega */}
        <View style={styles.deliverySection}>
          <Text style={styles.deliveryTitle}>Tipo de entrega</Text>
          
          <View style={styles.deliveryOptions}>
            <TouchableOpacity
              style={[
                styles.deliveryOption,
                tipoEntrega === 'cafeteria' && styles.deliveryOptionSelected,
              ]}
              onPress={() => {
                setTipoEntrega('cafeteria');
                setSalon('');
              }}
            >
              <Ionicons
                name={tipoEntrega === 'cafeteria' ? 'radio-button-on' : 'radio-button-off'}
                size={24}
                color={tipoEntrega === 'cafeteria' ? Colors.light.primary : '#999'}
              />
              <View style={styles.deliveryOptionContent}>
                <Text style={[
                  styles.deliveryOptionTitle,
                  tipoEntrega === 'cafeteria' && styles.deliveryOptionTitleSelected
                ]}>
                  Recoger en cafetería
                </Text>
                <Text style={styles.deliveryOptionDesc}>
                  Recoge tu pedido cuando esté listo
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.deliveryOption,
                tipoEntrega === 'aula' && styles.deliveryOptionSelected,
              ]}
              onPress={() => setTipoEntrega('aula')}
            >
              <Ionicons
                name={tipoEntrega === 'aula' ? 'radio-button-on' : 'radio-button-off'}
                size={24}
                color={tipoEntrega === 'aula' ? Colors.light.primary : '#999'}
              />
              <View style={styles.deliveryOptionContent}>
                <Text style={[
                  styles.deliveryOptionTitle,
                  tipoEntrega === 'aula' && styles.deliveryOptionTitleSelected
                ]}>
                  Entrega en aula
                </Text>
                <Text style={styles.deliveryOptionDesc}>
                  Te llevamos tu pedido al salón
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {tipoEntrega === 'aula' && (
            <View style={styles.salonInputContainer}>
              <Text style={styles.salonLabel}>Número de salón *</Text>
              <TextInput
                style={styles.salonInput}
                placeholder="Ej: 101, 2A, Laboratorio 3"
                value={salon}
                onChangeText={setSalon}
                autoCapitalize="none"
              />
            </View>
          )}
        </View>

        <View style={styles.totalSection}>
          <Text style={styles.totalLabel}>Total a pagar:</Text>
          <Text style={styles.totalAmount}>${total.toFixed(2)}</Text>
        </View>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.orderButton, isProcessing && styles.orderButtonDisabled]}
            onPress={handlePlaceOrder}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <ActivityIndicator color={Colors.light.white} />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={24} color={Colors.light.white} />
                <Text style={styles.orderButtonText}>Confirmar Pedido</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
    flexGrow: 1,
    padding: 16,
    paddingBottom: 120,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.light.background,
    padding: 32,
  },
  emptyText: {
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
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginBottom: 24,
  },
  cafeteriaSection: {
    backgroundColor: Colors.light.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cafeteriaName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginBottom: 16,
  },
  itemsList: {
    gap: 12,
    marginBottom: 16,
  },
  orderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    gap: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 4,
  },
  itemPrice: {
    fontSize: 12,
    color: '#666',
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.light.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
    minWidth: 30,
    textAlign: 'center',
  },
  itemTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.light.primary,
    minWidth: 60,
    textAlign: 'right',
  },
  removeButton: {
    padding: 4,
  },
  cafeteriaTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  cafeteriaTotalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
  },
  cafeteriaTotalAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.light.primary,
  },
  deliverySection: {
    backgroundColor: Colors.light.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  deliveryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginBottom: 16,
  },
  deliveryOptions: {
    gap: 12,
  },
  deliveryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#F0F0F0',
    backgroundColor: '#FAFAFA',
  },
  deliveryOptionSelected: {
    borderColor: Colors.light.primary,
    backgroundColor: '#FFF5F0',
  },
  deliveryOptionContent: {
    flex: 1,
    marginLeft: 12,
  },
  deliveryOptionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 4,
  },
  deliveryOptionTitleSelected: {
    color: Colors.light.primary,
  },
  deliveryOptionDesc: {
    fontSize: 12,
    color: '#666',
  },
  salonInputContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  salonLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 8,
  },
  salonInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: Colors.light.white,
    color: Colors.light.text,
  },
  totalSection: {
    backgroundColor: Colors.light.white,
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  totalLabel: {
    fontSize: 20,
    fontWeight: '600',
    color: Colors.light.text,
  },
  totalAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.light.primary,
  },
  footer: {
    padding: 16,
    backgroundColor: Colors.light.white,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  orderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.primary,
    borderRadius: 10,
    padding: 16,
    gap: 8,
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  orderButtonDisabled: {
    opacity: 0.7,
  },
  orderButtonText: {
    color: Colors.light.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
});

