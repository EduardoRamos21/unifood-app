# Configurar Reglas de Firebase Storage

## 🔧 Problema

Error: `storage/unknown` al intentar subir imágenes desde móvil.  
**Causa:** Las reglas de seguridad de Firebase Storage están bloqueando las subidas.

## ✅ Solución: Configurar Reglas de Storage

### Paso 1: Ir a Firebase Console

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Selecciona tu proyecto: **unifood-4de21**
3. En el menú lateral izquierdo, haz clic en **Storage**
4. Haz clic en la pestaña **Rules** (Reglas)

### Paso 2: Copiar y Pegar las Reglas

Copia y pega este código en el editor de reglas:

```javascript
rules_version = '2';

service firebase.storage {
  match /b/{bucket}/o {
    // Permitir lectura y escritura solo a usuarios autenticados
    match /{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### Paso 3: Publicar las Reglas

1. Haz clic en el botón **"Publicar"** (o "Publish")
2. Espera a que se confirme que las reglas se publicaron

### Paso 4: Probar

1. Vuelve a intentar subir una imagen desde tu dispositivo móvil
2. Debería funcionar ahora ✨

## 🔒 Reglas Recomendadas para Producción

Las reglas de arriba son **muy permisivas** (cualquier usuario autenticado puede subir/leer). 

Para **producción**, deberías usar reglas más estrictas como las que están en `storage.rules`:

- ✅ Solo cafeterías pueden subir imágenes de sus productos
- ✅ Solo superadmins pueden subir logos de cafeterías
- ✅ Validación de tipos de archivo (solo imágenes)
- ✅ Validación de tamaño de archivo (máximo 5MB)

### Usar Reglas Avanzadas (Opcional)

Si quieres usar las reglas más avanzadas del archivo `storage.rules`:

1. Lee el contenido de `storage.rules` en este proyecto
2. Cópialo completo
3. Pégalo en Firebase Console → Storage → Rules
4. Haz clic en "Publicar"

**Nota:** Las reglas avanzadas requieren verificación de roles en Firestore, que puede necesitar ajustes adicionales.

## 📝 Notas Importantes

### Para Desarrollo
Las reglas simples (`allow read, write: if request.auth != null`) son suficientes y funcionarán inmediatamente.

### Para Producción
Usa las reglas más estrictas del archivo `storage.rules` para mayor seguridad.

## ⚠️ Resolver Problemas

Si después de configurar las reglas sigue fallando:

1. **Verifica que estás autenticado** - El error puede ser que no tengas sesión iniciada
2. **Espera unos segundos** - Las reglas pueden tardar en propagarse
3. **Recarga la app** - Cierra y vuelve a abrir Expo Go
4. **Verifica en Firebase Console** - Asegúrate de que las reglas se publicaron correctamente

## 🔍 Verificar que Funcionó

Después de configurar las reglas:
- Intenta subir una imagen desde tu dispositivo móvil
- Debería funcionar sin el error `storage/unknown`
- La imagen debería aparecer en Firebase Storage → Files

