/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform } from 'react-native';


// Paleta de colores vibrante y juvenil para UniFood
const primaryColor = '#FF6B35'; // Naranja vibrante
const secondaryColor = '#4ECDC4'; // Azul/turquesa complementario
const backgroundColor = '#F5F5F7'; // Gris muy claro
const tintColorLight = primaryColor;
const tintColorDark = '#fff';

// Paleta ampliada para el módulo Estudiante (más colorida y atractiva)
export const StudentColors = {
  // Colores principales
  primary: '#FF6B35', // Naranja (mantener como acento)
  secondary: '#4ECDC4', // Turquesa
  
  // Colores adicionales para diferentes categorías y elementos
  blue: '#4285F4', // Azul vibrante para acciones
  purple: '#9C27B0', // Morado para elementos especiales
  green: '#34C759', // Verde para éxito/disponibilidad
  yellow: '#FFC107', // Amarillo para destacados
  pink: '#FF4081', // Rosa para elementos divertidos
  teal: '#26A69A', // Verde azulado
  
  // Colores de fondo
  background: '#FFFFFF',
  backgroundLight: '#F5F5F7', // Gris muy claro para el fondo principal
  backgroundGradient: ['#FFF9F5', '#F5F5F7'], // Gradiente sutil
  
  // Texto
  text: '#1A1A1A',
  textSecondary: '#666666',
  textLight: '#999999',
  
  // Estados
  success: '#34C759',
  error: '#FF3B30',
  warning: '#FFC107',
  info: '#4285F4',
  
  // Borders y dividers
  border: '#E0E0E0',
  divider: '#F0F0F0',
  
  // Sombras (para cards y elementos elevados)
  shadow: 'rgba(0, 0, 0, 0.1)',
};

export const Colors = {
  light: {
    text: '#11181C',
    background: backgroundColor,
    tint: tintColorLight,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: tintColorLight,
    primary: primaryColor,
    secondary: secondaryColor,
    white: '#fff',
    error: '#FF3B30',
    success: '#34C759',
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
    primary: primaryColor,
    secondary: secondaryColor,
    white: '#fff',
    error: '#FF3B30',
    success: '#34C759',
  },
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
