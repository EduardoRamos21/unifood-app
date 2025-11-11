# 🔄 Reintentar Build de Android

Después de corregir posibles problemas, sigue estos pasos:

## 📋 Paso 1: Limpiar Proyecto

```bash
cd "C:\Users\jorge\OneDrive\Escritorio\ESCRITORIO\UNACH\Septimo semestre\unifood\UniFood"

# Limpiar node_modules
Remove-Item -Recurse -Force node_modules

# Reinstalar dependencias
npm install
```

## 📋 Paso 2: Verificar Configuración

Asegúrate de que `app.json` tenga:
- ✅ `package` en `android`: `com.unifood.app`
- ✅ `projectId` en `extra.eas`
- ✅ Todos los plugins correctamente configurados

## 📋 Paso 3: Reintentar Build

```bash
eas build --profile development --platform android
```

## 🔍 Si Sigue Fallando

Necesito ver el error específico de los logs. En la página del build:

1. **Busca pestañas o secciones:**
   - "Logs" / "Build Logs"
   - "Prebuild" 
   - "Build"
   - "Error Details"

2. **Haz scroll hacia abajo** para ver mensajes en rojo

3. **Copia el mensaje de error exacto** y compártelo

---

## 💡 Errores Comunes y Soluciones

### Error: "Cannot find module"
- **Solución:** `npm install` y verifica que todas las dependencias estén en `package.json`

### Error: "File not found" (iconos/imágenes)
- **Solución:** Verifica que todos los archivos en `assets/images/` existan

### Error: "Plugin error"
- **Solución:** Simplifica los plugins temporalmente en `app.json`

### Error: "Configuration error"
- **Solución:** Verifica que `app.json` sea JSON válido

---

¡Comparte el error específico y te ayudo a solucionarlo! 🔍

