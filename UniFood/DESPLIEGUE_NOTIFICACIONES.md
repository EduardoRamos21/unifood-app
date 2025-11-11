# 📱 Guía de Despliegue: Notificaciones Push Nativas

Esta guía te ayudará a configurar y desplegar las notificaciones push para UniFood.

---

## ✅ Parte 1: App Móvil (Completado)

La app móvil ya está configurada:
- ✅ `expo-notifications` instalado
- ✅ Servicio de notificaciones creado (`services/notifications.ts`)
- ✅ Integrado en `AuthContext` para registrar tokens automáticamente

**Lo que ya funciona:**
- Al iniciar sesión, la app solicita permisos de notificaciones
- Se obtiene un token único del dispositivo
- El token se guarda en Firestore (`users/{userId}.notificationToken`)

---

## ⚙️ Parte 2: Configurar Cloud Functions

### Paso 1: Instalar Firebase CLI

```bash
npm install -g firebase-tools
```

### Paso 2: Iniciar sesión en Firebase

```bash
firebase login
```

### Paso 3: Inicializar Functions en tu proyecto

```bash
cd UniFood
firebase init functions
```

**Opciones a seleccionar:**
- Language: **JavaScript**
- ESLint: **Yes** (recomendado)
- Install dependencies: **Yes**

### Paso 4: Verificar configuración

Asegúrate de que `firebase.json` incluya:

```json
{
  "functions": {
    "source": "functions"
  }
}
```

### Paso 5: Instalar dependencias de Functions

```bash
cd functions
npm install
```

### Paso 6: Desplegar Functions

```bash
# Desde la raíz del proyecto
firebase deploy --only functions
```

O específicamente:

```bash
firebase deploy --only functions:onOrderCreated,functions:onOrderStatusUpdated
```

---

## 🔍 Verificar que Funciona

### 1. Ver logs de Functions

```bash
firebase functions:log
```

### 2. Probar manualmente

1. **Crea un pedido desde la app (como estudiante)**
   - Deberías ver en los logs: "Nuevo pedido creado"
   - La cafetería debería recibir una notificación push

2. **Actualiza el estado del pedido (como cafetería)**
   - Cambia el estado de "pendiente" a "recibido"
   - El estudiante debería recibir una notificación push

---

## 📝 Estructura de Datos en Firestore

### Documento de Usuario (`users/{userId}`)

```javascript
{
  nombre: "Juan Pérez",
  email: "juan@example.com",
  role: "student" | "cafeteria" | "superadmin",
  cafeteriaId: "cafe-123", // Solo si role === "cafeteria"
  notificationToken: "ExponentPushToken[xxxxx]", // Token de Expo
  notificationTokenUpdatedAt: "2025-01-11T10:00:00Z"
}
```

### Documento de Pedido (`orders/{orderId}`)

```javascript
{
  studentId: "user-123",
  cafeteriaId: "cafe-456", // ← ID específico de la cafetería
  cafeteriaName: "Cafetería Central",
  items: [...],
  total: 150.00,
  status: "pendiente" | "recibido" | "en_preparacion" | "listo" | "completado",
  timestamp: Timestamp,
  createdAt: "2025-01-11T10:00:00Z"
}
```

---

## 🎯 Garantía de Seguridad

**Las notificaciones SOLO se envían a la cafetería correcta:**

```javascript
// En onOrderCreated:
.where('cafeteriaId', '==', order.cafeteriaId) // ← Solo esta cafetería
```

Esto asegura que:
- ✅ Si un estudiante ordena de "Cafetería A" → Solo "Cafetería A" recibe notificación
- ✅ Si un estudiante ordena de "Cafetería B" → Solo "Cafetería B" recibe notificación
- ❌ **NUNCA** se envía notificación a todas las cafeterías

---

## 🐛 Solución de Problemas

### Problema: No se reciben notificaciones

**Verificaciones:**
1. ¿El usuario tiene `notificationToken` en Firestore?
   - Revisa: `users/{userId}.notificationToken`
   - Si está vacío, el usuario debe reiniciar sesión

2. ¿Las Functions están desplegadas?
   ```bash
   firebase functions:list
   ```

3. ¿Hay errores en los logs?
   ```bash
   firebase functions:log --limit 50
   ```

4. ¿El dispositivo tiene permisos de notificaciones?
   - Verifica en configuración del dispositivo

### Problema: "fetch is not defined" en Functions

Si ves este error, necesitas usar `node-fetch`:

```bash
cd functions
npm install node-fetch
```

Y en `index.js`:

```javascript
const fetch = require('node-fetch');
```

---

## 📱 Configuración de Expo Push Notifications

Las notificaciones usan **Expo Push Notification Service** que:
- ✅ Funciona en iOS, Android y Web
- ✅ No requiere configuración adicional de certificados
- ✅ Es gratis para uso moderado

**Límites:**
- 1 millón de notificaciones por mes (gratis)
- Rate limit: 100 notificaciones por segundo

---

## 🔄 Próximos Pasos (Opcionales)

1. **Navegación desde notificaciones:**
   - Agregar deep linking para que al presionar una notificación navegue a la pantalla correcta

2. **Badges de notificaciones:**
   - Mostrar número de pedidos pendientes en el ícono de la app

3. **Notificaciones locales:**
   - Recordatorios programados (ej: "Tu pedido lleva 15 minutos en preparación")

---

## 📚 Recursos

- [Expo Notifications Docs](https://docs.expo.dev/versions/latest/sdk/notifications/)
- [Firebase Cloud Functions Docs](https://firebase.google.com/docs/functions)
- [Expo Push Notification API](https://docs.expo.dev/push-notifications/sending-notifications/)

---

## ✅ Checklist de Despliegue

- [ ] Firebase CLI instalado y configurado
- [ ] `firebase init functions` ejecutado
- [ ] Dependencias instaladas (`npm install` en `functions/`)
- [ ] Functions desplegadas (`firebase deploy --only functions`)
- [ ] Probado crear pedido (verificar notificación a cafetería)
- [ ] Probado actualizar estado (verificar notificación a estudiante)
- [ ] Verificado que solo la cafetería correcta recibe notificaciones

---

¡Listo! Las notificaciones push deberían funcionar ahora. 🎉

