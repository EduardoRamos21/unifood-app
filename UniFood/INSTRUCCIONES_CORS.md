# 🔧 Solución Rápida: Error de CORS al Subir Imágenes

## ⚠️ Problema

Al intentar subir imágenes desde la versión web, aparece este error:
```
Access to XMLHttpRequest... has been blocked by CORS policy
```

## ✅ Solución Rápida (2 opciones)

### Opción 1: Script Automático (Recomendado) 🚀

1. **Ejecuta el script en PowerShell:**
   ```powershell
   cd "C:\Users\jorge\OneDrive\Escritorio\ESCRITORIO\UNACH\Septimo semestre\unifood\UniFood"
   .\scripts\configurar-cors.ps1
   ```

2. **Si no tienes Google Cloud SDK instalado**, el script te dará instrucciones.

3. **Si no estás autenticado**, ejecuta primero:
   ```powershell
   gcloud auth login
   ```

### Opción 2: Manual 📝

1. **Instala Google Cloud SDK** (si no lo tienes):
   - Con Chocolatey: `choco install gcloudsdk`
   - O descarga: https://cloud.google.com/sdk/docs/install

2. **Autentica:**
   ```powershell
   gcloud auth login
   gcloud config set project unifood-4de21
   ```

3. **Configura CORS:**
   ```powershell
   gsutil cors set cors.json gs://unifood-4de21.firebasestorage.app
   ```

## 📱 Solución Temporal

**Mientras configuras CORS**, puedes probar en un **dispositivo móvil** (Android/iOS) donde **NO hay problemas de CORS**.

- En Android: `npm start` y luego presiona `a` en la terminal
- En iOS: `npm start` y luego presiona `i` (requiere Mac)

## ✅ Verificar que Funcionó

1. Espera 1-2 minutos después de configurar CORS
2. Intenta subir una imagen desde web
3. Si aún falla, limpia caché del navegador (Ctrl+Shift+Delete)

## 📄 Archivos Creados

- `scripts/configurar-cors.ps1` - Script automático
- `cors.json` - Configuración de CORS
- `CORREGIR_CORS_FIREBASE.md` - Documentación detallada

