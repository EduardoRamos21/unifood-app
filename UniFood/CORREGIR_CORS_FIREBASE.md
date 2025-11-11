# Cómo Corregir Error de CORS en Firebase Storage

## Problema

Al intentar subir imágenes desde la versión web, aparece un error de CORS:

```
Access to XMLHttpRequest at 'https://firebasestorage.googleapis.com/...' from origin 'http://localhost:8081' has been blocked by CORS policy
```

## Solución

Este error ocurre porque Firebase Storage requiere configuración de CORS para permitir requests desde el navegador web.

### Pasos para Configurar CORS en Firebase Storage:

1. **Instala Google Cloud SDK** (si no lo tienes):
   ```bash
   # Windows (usando Chocolatey)
   choco install gcloudsdk
   
   # O descarga desde: https://cloud.google.com/sdk/docs/install
   ```

2. **Autentica con Firebase:**
   ```bash
   gcloud auth login
   gcloud config set project unifood-4de21
   ```

3. **Crea un archivo `cors.json`** en la raíz del proyecto:
   ```json
   [
     {
       "origin": ["http://localhost:8081", "http://localhost:19006"],
       "method": ["GET", "POST", "PUT", "DELETE", "HEAD"],
       "maxAgeSeconds": 3600,
       "responseHeader": ["Content-Type", "Authorization"]
     }
   ]
   ```

4. **Aplica la configuración CORS:**
   ```bash
   gsutil cors set cors.json gs://unifood-4de21.firebasestorage.app
   ```

### Alternativa: Configurar desde Firebase Console

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Selecciona tu proyecto: `unifood-4de21`
3. Ve a **Storage** → **Rules**
4. Asegúrate de que las reglas permitan acceso (para desarrollo):
   ```
   rules_version = '2';
   service firebase.storage {
     match /b/{bucket}/o {
       match /{allPaths=**} {
         allow read, write: if request.auth != null;
       }
     }
   }
   ```

5. Ve a **Storage** → **Settings** → Busca opciones de CORS (si están disponibles)

### Nota sobre Desarrollo Local

- En desarrollo, el error de CORS es común en web
- **Solución temporal**: Prueba en un dispositivo móvil (Android/iOS) donde no hay problemas de CORS
- **Solución permanente**: Configura CORS como se describe arriba

### Verificar que Funciona

Después de configurar CORS, intenta subir una imagen nuevamente. Si el error persiste:

1. Verifica que el archivo `cors.json` está correcto
2. Espera unos minutos (los cambios pueden tardar en propagarse)
3. Prueba limpiar caché del navegador

