# 🚀 Guía: Configurar EAS Build para Notificaciones Push

Esta guía te ayudará a crear un build de desarrollo con EAS Build para que las notificaciones push funcionen correctamente.

---

## ⚠️ Importante: Por qué necesitas EAS Build

**Expo Go NO soporta notificaciones push reales** porque:
- Expo Go usa un proyecto compartido sin tu configuración nativa
- Las notificaciones push requieren configuración única por proyecto
- Necesitas un build nativo personalizado

**Con EAS Build:**
- ✅ Creas un build personalizado de tu app
- ✅ Las notificaciones push funcionan completamente
- ✅ Puedes probar en dispositivos físicos
- ✅ Preparado para producción

---

## 📋 Paso 1: Iniciar Sesión en EAS

```bash
cd UniFood
eas login
```

Ingresa tu email de Expo o crea una cuenta si no tienes una.

---

## 📋 Paso 2: Configurar el Proyecto (Primera Vez)

Si es la primera vez que usas EAS en este proyecto:

```bash
eas init
```

Selecciona:
- **Project ID:** Dejar que EAS lo genere automáticamente (o usar uno existente)

Esto creará/actualizará tu `app.json` con el `projectId` de EAS.

---

## 📋 Paso 3: Verificar Configuración

Asegúrate de que `eas.json` existe y tiene el perfil de desarrollo:

```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "android": {
        "gradleCommand": ":app:assembleDebug"
      }
    }
  }
}
```

---

## 📋 Paso 4: Crear Build de Desarrollo

### Opción A: Android

```bash
eas build --profile development --platform android
```

**Opciones durante el build:**
- **¿Usar EAS Build?** → Sí
- **¿Quieres subir tus credenciales?** → Sí (primera vez)
- **Android Keystore:** Dejar que EAS lo genere (o usar uno existente)

**Tiempo estimado:** 10-20 minutos

### Opción B: iOS

```bash
eas build --profile development --platform ios
```

**Requisitos previos:**
- ✅ Cuenta de Apple Developer (gratis para desarrollo personal, $99/año para App Store)
- ✅ Mac con Xcode (para iOS Simulator) **O** dispositivo iOS físico

**Opciones durante el build:**
- **¿Usar EAS Build?** → Sí
- **¿Quieres subir tus credenciales?** → Sí (primera vez)
- **Apple Developer Account:** Tu cuenta de Apple ID
- **Bundle Identifier:** Dejar que EAS lo genere (o usar uno personalizado)
- **Distribution Certificate y Provisioning Profile:** Dejar que EAS los genere

**Tiempo estimado:** 15-25 minutos

**Nota:** La primera vez en iOS puede tomar más tiempo porque EAS necesita generar certificados.

---

## 📋 Paso 5: Instalar el Build en tu Dispositivo

### Para Android

#### Opción A: Descargar y Instalar Manualmente

1. Al terminar el build, EAS te dará un enlace de descarga
2. Descarga el archivo `.apk` en tu dispositivo Android
3. Permite "Instalar desde fuentes desconocidas" en tu dispositivo
4. Instala el APK

#### Opción B: Usar QR Code (si EAS lo proporciona)

1. Escanea el QR code con tu dispositivo
2. Descarga e instala directamente

### Para iOS

#### Opción A: iOS Simulator (si tienes Mac)

1. EAS construirá el build y te dará un enlace
2. Descarga el archivo `.tar.gz`
3. Extrae y arrastra a iOS Simulator:
   ```bash
   # En Mac
   open -a Simulator
   # Arrastra el archivo .app al Simulator
   ```

#### Opción B: Dispositivo iOS Físico

1. Al terminar el build, EAS te dará un enlace de descarga
2. Descarga el archivo `.ipa` en tu Mac
3. **Opción 1 - TestFlight (recomendado):**
   - Sube a TestFlight usando: `eas submit --platform ios`
   - Instala TestFlight en tu iPhone
   - Recibe el enlace de invitación
   
4. **Opción 2 - Instalación Directa (requiere cuenta de desarrollador):**
   - Usa Apple Configurator 2 o Xcode
   - Conecta tu iPhone por USB
   - Instala el `.ipa` usando Xcode → Devices and Simulators

---

## 📋 Paso 6: Conectar el Build con Expo Dev Server

Una vez instalado el build de desarrollo:

```bash
# En tu computadora
npx expo start --dev-client
```

**O simplemente:**
```bash
npm start
```

Luego:

### Para Android:
- Abre la app "UniFood" (el build que instalaste, NO Expo Go)
- Escanea el QR code que aparece en la terminal
- La app se conectará al servidor de desarrollo

### Para iOS:
- **En Simulator:** Se conecta automáticamente si están en la misma red
- **En dispositivo físico:** 
  - Abre la app "UniFood" 
  - Escanea el QR code o ingresa la URL manualmente
  - **Importante:** Asegúrate de que tu iPhone y computadora estén en la misma red WiFi

---

## 🔍 Verificar que Funciona

1. **Inicia sesión** en la app (usando el build de desarrollo)
2. **Acepta permisos** de notificaciones
3. **Revisa la consola** - deberías ver:
   ```
   Token de notificaciones obtenido: ExponentPushToken[xxxxx]
   ```
4. **Revisa Firestore** - en `users/{userId}` deberías ver:
   ```javascript
   {
     notificationToken: "ExponentPushToken[xxxxx]",
     notificationTokenUpdatedAt: "2025-01-11T..."
   }
   ```

---

## 🔄 Alternativa: Build para Ambas Plataformas

Si quieres crear builds para Android e iOS al mismo tiempo:

```bash
eas build --profile development --platform all
```

**Nota:** Esto tomará más tiempo pero crearás ambos builds en paralelo.

---

## 🔧 Solución de Problemas

### Error: "No projectId found"

Si ves este error después de crear el build:

1. Verifica que `app.json` tenga:
   ```json
   {
     "expo": {
       "extra": {
         "eas": {
           "projectId": "xxxxx-xxxxx-xxxxx"
         }
       }
     }
   }
   ```

2. Si no está, ejecuta:
   ```bash
   eas init
   ```

### El build no se conecta al servidor

1. Asegúrate de que tu computadora y dispositivo estén en la misma red WiFi
2. Verifica que el firewall no esté bloqueando el puerto
3. Intenta usar `--tunnel`:
   ```bash
   npx expo start --dev-client --tunnel
   ```

### Las notificaciones no llegan

1. Verifica que el token esté guardado en Firestore
2. Verifica que las Cloud Functions estén desplegadas
3. Revisa los logs de Cloud Functions:
   ```bash
   firebase functions:log
   ```

---

## 📊 Comandos Útiles

```bash
# Ver builds anteriores
eas build:list

# Ver detalles de un build específico
eas build:view [BUILD_ID]

# Cancelar un build en progreso
eas build:cancel [BUILD_ID]

# Ver configuración actual
eas build:configure

# Iniciar servidor de desarrollo
npx expo start --dev-client
```

---

## 💡 Diferencias entre Builds

### Development Build
- ✅ Conectado a Expo Dev Server
- ✅ Hot reload funcionando
- ✅ Notificaciones push funcionando
- ✅ Fácil de actualizar (solo recarga)

### Preview Build
- ✅ APK/AAB listo para compartir
- ✅ No requiere conexión al dev server
- ✅ Para probar con usuarios beta
- ❌ No tiene hot reload

### Production Build
- ✅ Optimizado para la tienda
- ✅ Para Play Store / App Store
- ✅ Sin conexión al dev server
- ❌ No tiene hot reload

---

## ✅ Checklist

- [ ] EAS CLI instalado (`npm install -g eas-cli`)
- [ ] Sesión iniciada (`eas login`)
- [ ] Proyecto inicializado (`eas init`)
- [ ] `eas.json` configurado
- [ ] Build de desarrollo creado
- [ ] Build instalado en dispositivo
- [ ] Servidor de desarrollo corriendo
- [ ] App conectada al servidor
- [ ] Token de notificaciones registrado
- [ ] Cloud Functions desplegadas

---

## 🎉 Próximos Pasos

Una vez que tengas el build funcionando:

1. **Despliega Cloud Functions:**
   ```bash
   firebase deploy --only functions
   ```

2. **Prueba el flujo completo:**
   - Estudiante crea pedido → Cafetería recibe notificación
   - Cafetería actualiza estado → Estudiante recibe notificación

3. **Verifica en los logs:**
   ```bash
   firebase functions:log
   ```

---

¡Listo! Ahora las notificaciones push deberían funcionar correctamente. 🚀

