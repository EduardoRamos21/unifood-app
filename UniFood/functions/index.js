const functions = require('firebase-functions');
const admin = require('firebase-admin');
const fetch = require('node-fetch');

admin.initializeApp();

const db = admin.firestore();

/**
 * Cloud Function: Notificar a la cafetería cuando se crea un nuevo pedido
 * 
 * IMPORTANTE: Solo notifica a usuarios de la cafetería específica del pedido
 * No envía notificaciones a otras cafeterías
 */
exports.onOrderCreated = functions.firestore
  .document('orders/{orderId}')
  .onCreate(async (snap, context) => {
    const order = snap.data();
    const orderId = context.params.orderId;

    console.log(`Nuevo pedido creado: ${orderId} para cafetería: ${order.cafeteriaId}`);

    // Obtener información del estudiante (para mostrar en la notificación)
    let studentName = 'Un estudiante';
    try {
      const studentDoc = await db.collection('users').doc(order.studentId).get();
      if (studentDoc.exists) {
        const studentData = studentDoc.data();
        studentName = studentData.nombre || 'Un estudiante';
      }
    } catch (error) {
      console.error('Error al obtener datos del estudiante:', error);
    }

    // ⚠️ GARANTÍA: Buscar SOLO usuarios de la cafetería específica del pedido
    // Esto asegura que solo esa cafetería recibe la notificación
    try {
      const cafeteriaUsersSnapshot = await db.collection('users')
        .where('role', '==', 'cafeteria')
        .where('cafeteriaId', '==', order.cafeteriaId) // ← Solo esta cafetería específica
        .get();

      if (cafeteriaUsersSnapshot.empty) {
        console.log(`No se encontraron usuarios para la cafetería ${order.cafeteriaId}`);
        return null;
      }

      // Enviar notificación a cada usuario de la cafetería
      const notificationPromises = [];
      
      cafeteriaUsersSnapshot.forEach((userDoc) => {
        const userData = userDoc.data();
        const notificationToken = userData.notificationToken;

        if (!notificationToken) {
          console.log(`Usuario ${userDoc.id} no tiene token de notificaciones`);
          return;
        }

        // Preparar el mensaje de la notificación
        const message = {
          notification: {
            title: '🍽️ Nuevo Pedido Recibido',
            body: `${studentName} realizó un pedido de $${order.total.toFixed(2)}`,
          },
          data: {
            type: 'new_order',
            orderId: orderId,
            cafeteriaId: order.cafeteriaId,
            total: order.total.toString(),
          },
          token: notificationToken,
        };

        // Enviar notificación usando Expo Push Notification API
        notificationPromises.push(
          sendExpoPushNotification(notificationToken, {
            title: '🍽️ Nuevo Pedido Recibido',
            body: `${studentName} realizó un pedido de $${order.total.toFixed(2)}`,
            data: {
              type: 'new_order',
              orderId: orderId,
              cafeteriaId: order.cafeteriaId,
            },
          })
        );
      });

      await Promise.all(notificationPromises);
      console.log(`Notificaciones enviadas a ${cafeteriaUsersSnapshot.size} usuario(s) de la cafetería ${order.cafeteriaId}`);

      return null;
    } catch (error) {
      console.error('Error al enviar notificaciones a la cafetería:', error);
      return null;
    }
  });

/**
 * Cloud Function: Notificar al estudiante cuando cambia el estado de su pedido
 */
exports.onOrderStatusUpdated = functions.firestore
  .document('orders/{orderId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();
    const orderId = context.params.orderId;

    // Solo enviar notificación si el estado cambió
    if (before.status === after.status) {
      return null;
    }

    console.log(`Estado del pedido ${orderId} cambió de "${before.status}" a "${after.status}"`);

    // Obtener token de notificaciones del estudiante
    try {
      const studentDoc = await db.collection('users').doc(after.studentId).get();
      
      if (!studentDoc.exists) {
        console.log(`Estudiante ${after.studentId} no encontrado`);
        return null;
      }

      const studentData = studentDoc.data();
      const notificationToken = studentData.notificationToken;

      if (!notificationToken) {
        console.log(`Estudiante ${after.studentId} no tiene token de notificaciones`);
        return null;
      }

      // Mensajes según el estado
      let title = '';
      let body = '';

      switch (after.status) {
        case 'recibido':
          title = '✅ Pedido Recibido';
          body = `${after.cafeteriaName || 'La cafetería'} ha recibido tu pedido`;
          break;
        case 'en_preparacion':
          title = '👨‍🍳 En Preparación';
          body = `Tu pedido está siendo preparado en ${after.cafeteriaName || 'la cafetería'}`;
          break;
        case 'listo':
          title = '🎉 ¡Tu Pedido Está Listo!';
          body = `Tu pedido está listo para ${after.tipoEntrega === 'aula' ? 'entrega' : 'recoger'} en ${after.cafeteriaName || 'la cafetería'}`;
          break;
        case 'completado':
          title = '✅ Pedido Completado';
          body = `Tu pedido ha sido completado. ¡Gracias por tu compra!`;
          break;
        default:
          title = 'Actualización de Pedido';
          body = `Tu pedido ha sido actualizado`;
      }

      // Enviar notificación
      await sendExpoPushNotification(notificationToken, {
        title: title,
        body: body,
        data: {
          type: 'order_status_update',
          orderId: orderId,
          status: after.status,
          cafeteriaId: after.cafeteriaId,
        },
      });

      console.log(`Notificación enviada al estudiante ${after.studentId} sobre cambio de estado`);
      return null;
    } catch (error) {
      console.error('Error al enviar notificación al estudiante:', error);
      return null;
    }
  });

/**
 * Función auxiliar para enviar notificaciones usando Expo Push Notification API
 */
async function sendExpoPushNotification(token, { title, body, data }) {
  const expoPushEndpoint = 'https://exp.host/--/api/v2/push/send';

  const message = {
    to: token,
    sound: 'default',
    title: title,
    body: body,
    data: data,
    priority: 'high',
    channelId: 'default',
  };

  try {
    const response = await fetch(expoPushEndpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-Encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    });

    const result = await response.json();

    if (result.data?.status === 'error') {
      console.error('Error al enviar notificación Expo:', result.data.message);
      throw new Error(result.data.message);
    }

    return result;
  } catch (error) {
    console.error('Error en fetch a Expo Push API:', error);
    throw error;
  }
}

