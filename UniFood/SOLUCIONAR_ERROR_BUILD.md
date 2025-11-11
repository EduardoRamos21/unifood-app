# 🔧 Solución de Error en Build

Si el build falla en la fase "Prebuild", prueba estas soluciones:

## 📋 Paso 1: Revisar los Logs

Abre el enlace de los logs del build y busca el error específico:
```
https://expo.dev/accounts/eduardo345/projects/UniFood/builds/[BUILD_ID]
```

Busca especialmente:
- Errores en la fase "Prebuild"
- Archivos faltantes
- Problemas con plugins
- Errores de configuración

---

## 🔍 Soluciones Comunes

### Solución 1: Limpiar y Reconstruir

```bash
cd UniFood

# Limpiar node_modules
rm -rf node_modules
# O en Windows PowerShell:
Remove-Item -Recurse -Force node_modules

# Limpiar caché de Expo
npx expo start --clear

# Reinstalar dependencias
npm install
```

### Solución 2: Verificar Archivos Requeridos

Asegúrate de que estos archivos existan:
- ✅ `assets/images/icon.png`
- ✅ `assets/images/android-icon-foreground.png`
- ✅ `assets/images/android-icon-background.png`
- ✅ `assets/images/android-icon-monochrome.png`
- ✅ `assets/images/splash-icon.png`

### Solución 3: Simplificar Plugins Temporalmente

Si el error es con plugins, prueba comentar temporalmente plugins en `app.json`:

```json
{
  "expo": {
    "plugins": [
      "expo-router"
      // Comenta temporalmente otros plugins para probar
    ]
  }
}
```

### Solución 4: Verificar app.json

Asegúrate de que `app.json` tenga:
- ✅ `package` en `android` (ya lo tienes: `com.unifood.app`)
- ✅ `projectId` en `extra.eas` (ya lo tienes)
- ✅ Todos los paths de imágenes sean correctos

### Solución 5: Build Local (Alternativa)

Si EAS Build sigue fallando, puedes intentar un build local:

```bash
# Instalar dependencias adicionales
npm install -g @expo/cli

# Prebuild local
npx expo prebuild

# Luego intentar build en EAS de nuevo
eas build --profile development --platform android --local
```

---

## 🔄 Reintentar el Build

Una vez que identifiques el problema y lo soluciones:

```bash
eas build --profile development --platform android
```

---

## 📞 Si el Problema Persiste

Comparte:
1. El error específico de los logs de EAS
2. La fase donde falla (Prebuild, Build, etc.)
3. Cualquier mensaje de error específico

---

¡Con esa información puedo ayudarte mejor! 🔍

