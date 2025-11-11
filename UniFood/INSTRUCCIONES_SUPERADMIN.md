# Instrucciones para Configurar el Superadmin

## Paso 1: Crear el Usuario Superadmin en Firebase

### En la Consola de Firebase (web):

1. **Ve a Authentication:**
   - Abre tu proyecto en [Firebase Console](https://console.firebase.google.com/)
   - Selecciona tu proyecto: `unifood-4de21`
   - Ve a **Authentication** → **Users**

2. **Crear un nuevo usuario:**
   - Click en **"Add user"** o **"Agregar usuario"**
   - Ingresa un email (ej: `admin@unifood.com`)
   - Ingresa una contraseña (guárdala bien)
   - Click en **"Add user"**

3. **Crear el documento en Firestore:**
   - Ve a **Firestore Database**
   - Selecciona la colección **`users`**
   - Click en **"Add document"** o usa el ID del usuario que acabas de crear
   - **ID del documento:** Copia el UID del usuario que creaste (lo encuentras en Authentication → Users)
   - Agrega estos campos:
     ```
     nombre: "Admin Principal" (o el nombre que quieras)
     email: "admin@unifood.com" (el email que usaste)
     role: "superadmin"
     createdAt: "2025-01-11T00:00:00Z" (fecha actual)
     ```
   - Click en **"Save"**

## Paso 2: Iniciar Sesión como Superadmin

1. Abre la app UniFood
2. En la pantalla de login, usa el email y contraseña que creaste
3. El sistema automáticamente te redirigirá al panel de administración

## Paso 3: Crear la Primera Cafetería

Una vez dentro del panel de administración:

1. Ve a la pestaña **"Cafeterías"** (ícono de restaurante)
2. Click en el botón flotante **"+"** (esquina inferior derecha)
3. Completa el formulario:
   - **Nombre:** Ej: "Cafetería Central"
   - **Descripción:** (opcional)
   - **Horario:** Ej: "Lun-Vie 8:00 - 18:00" (opcional)
   - **Logo:** Click en el área de imagen para subir un logo (opcional)
4. Click en **"Crear"**

¡Listo! Ya tienes tu primera cafetería creada.

## Nota Importante

- **El rol superadmin solo se puede asignar manualmente** desde Firebase Console
- Los usuarios nuevos siempre se crean con `role: 'student'` por defecto
- Una vez creada una cafetería, puedes "promover" estudiantes a cafetería desde el panel de admin

