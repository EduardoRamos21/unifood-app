# 🚀 Configurar Firebase Functions para Notificaciones Push

## Paso 1: Instalar Firebase CLI

```bash
npm install -g firebase-tools
```

## Paso 2: Iniciar sesión en Firebase

```bash
firebase login
```

Esto abrirá tu navegador para autenticarte con tu cuenta de Firebase.

## Paso 3: Vincular tu proyecto

```bash
cd UniFood
firebase use --add
```

Selecciona tu proyecto Firebase (`unifood-4de21` o el nombre que tengas).

## Paso 4: Instalar dependencias de Functions

```bash
cd functions
npm install
```

Esto instalará `firebase-admin`, `firebase-functions`, y `node-fetch`.

## Paso 5: Desplegar Functions

```bash
# Desde la raíz del proyecto (UniFood/)
firebase deploy --only functions
```

Esto desplegará:
- `onOrderCreated` - Notifica a la cafetería cuando se crea un pedido
- `onOrderStatusUpdated` - Notifica al estudiante cuando cambia el estado

## ✅ Verificar que funciona

### Ver logs de Functions:
```bash
firebase functions:log
```

### Probar:
1. **Abre la app en tu dispositivo Android**
2. **Inicia sesión** (como estudiante o cafetería)
   - La app solicitará permisos de notificaciones
   - Acepta los permisos
3. **Crea un pedido** (como estudiante)
   - La cafetería debería recibir una notificación push
4. **Cambia el estado del pedido** (como cafetería)
   - El estudiante debería recibir una notificación push

## 🐛 Solución de problemas

### Error: "firebase: command not found"
- Asegúrate de haber instalado Firebase CLI: `npm install -g firebase-tools`

### Error: "Project not found"
- Ejecuta: `firebase use --add` y selecciona tu proyecto

### Error: "fetch is not defined"
- Ya está solucionado: `node-fetch` está incluido en `package.json`

### No se reciben notificaciones
1. Verifica que las Functions estén desplegadas:
   ```bash
   firebase functions:list
   ```
2. Verifica que el usuario tenga `notificationToken` en Firestore:
   - Ve a Firebase Console > Firestore
   - Revisa `users/{userId}.notificationToken`
3. Revisa los logs de Functions:
   ```bash
   firebase functions:log --limit 20
   ```

---

¡Listo! Una vez desplegadas las Functions, las notificaciones push funcionarán automáticamente. 🎉

