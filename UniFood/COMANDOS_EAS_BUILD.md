# 🚀 Comandos Rápidos: EAS Build

Guía rápida de comandos para crear builds con EAS.

---

## 📱 Android

### Build de Desarrollo (para probar notificaciones)

```bash
cd UniFood
eas build --profile development --platform android
```

### Build de Preview (APK para compartir)

```bash
eas build --profile preview --platform android
```

### Build de Producción (para Play Store)

```bash
eas build --profile production --platform android
```

---

## 🍎 iOS

### Build de Desarrollo (para probar notificaciones)

```bash
cd UniFood
eas build --profile development --platform ios
```

**Requisitos:**
- Cuenta de Apple Developer (gratis para desarrollo personal)
- Mac con Xcode (para simulador) **O** dispositivo iOS físico

### Build de Preview (para TestFlight)

```bash
eas build --profile preview --platform ios
```

### Build de Producción (para App Store)

```bash
eas build --profile production --platform ios
```

---

## 🌐 Ambas Plataformas

### Build de Desarrollo para Android e iOS

```bash
eas build --profile development --platform all
```

**Tiempo estimado:** 20-40 minutos (se ejecutan en paralelo)

---

## 📋 Comandos Útiles

### Ver lista de builds

```bash
eas build:list
```

### Ver detalles de un build específico

```bash
eas build:view [BUILD_ID]
```

### Ver builds en progreso

```bash
eas build:list --status in-progress
```

### Cancelar un build

```bash
eas build:cancel [BUILD_ID]
```

### Configurar credenciales

```bash
eas build:configure
```

---

## 🔍 Verificar Estado

### Iniciar sesión

```bash
eas login
```

### Verificar cuenta actual

```bash
eas whoami
```

### Verificar proyecto

```bash
eas project:info
```

---

## 📦 Subir a Tiendas

### Subir Android a Play Store

```bash
eas submit --platform android
```

### Subir iOS a App Store (vía TestFlight)

```bash
eas submit --platform ios
```

---

## 💡 Tips

1. **Primera vez:** El primer build toma más tiempo porque EAS genera certificados
2. **Builds posteriores:** Son más rápidos (~10-15 min) porque reutilizan certificados
3. **Notificaciones:** Solo funcionan en builds de desarrollo o producción, NO en Expo Go
4. **Actualizaciones:** Puedes actualizar código sin rebuild usando `expo start --dev-client`

---

## ⚡ Flujo Rápido para iOS

```bash
# 1. Iniciar sesión (solo primera vez)
eas login

# 2. Inicializar proyecto (solo primera vez)
eas init

# 3. Crear build de desarrollo
eas build --profile development --platform ios

# 4. Esperar a que termine (~15-25 min)

# 5. Descargar e instalar en tu iPhone/Mac

# 6. Conectar con dev server
npx expo start --dev-client

# 7. Abrir la app y escanear QR
```

---

¡Listo! 🎉

