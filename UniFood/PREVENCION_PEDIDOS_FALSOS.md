# Sistema de Prevención de Pedidos Falsos

## Problema Identificado

Existe el riesgo de que estudiantes realicen pedidos sin intención de pagar o recoger, causando pérdidas a las cafeterías.

## Soluciones Implementadas

### 1. **Sistema de Confirmación de Entrega** ✅
- Cuando un pedido está marcado como "Listo", la cafetería debe confirmar la entrega
- Solo después de confirmar, el pedido pasa a estado "Completado"
- Esto permite rastrear pedidos que no fueron recogidos

### 2. **Registro de Tipo de Entrega** ✅
- Los estudiantes deben especificar si recogerán en cafetería o si requieren entrega en aula
- Si es entrega en aula, deben especificar el número de salón
- Esto permite verificación física de la entrega

## Soluciones Adicionales Recomendadas

### 3. **Sistema de Calificaciones/Reputación** ⭐
**Implementación sugerida:**
- Agregar campo `reputacion` a cada usuario (inicia en 100)
- Cuando un pedido no es recogido o no se paga:
  - Reducir reputación del estudiante (-10 puntos)
  - Bloquear temporalmente pedidos si reputación < 50
- Mostrar advertencia a cafeterías cuando un estudiante tiene baja reputación

**Campos en Firestore `users`:**
```javascript
{
  reputacion: 100, // 0-100
  pedidosCancelados: 0,
  ultimaCancelacion: null // timestamp
}
```

### 4. **Límite de Pedidos Pendientes** ⭐
**Implementación sugerida:**
- Limitar a 2-3 pedidos pendientes por estudiante simultáneamente
- No permitir nuevos pedidos hasta que al menos uno esté completado o cancelado
- Esto evita acumulación de pedidos no recogidos

**Lógica en `checkout.tsx`:**
```typescript
// Antes de crear pedido, verificar:
const pendingOrders = await getPendingOrdersCount(user.uid);
if (pendingOrders >= 3) {
  Alert.alert('Límite alcanzado', 'Tienes demasiados pedidos pendientes. Completa o cancela uno primero.');
  return;
}
```

### 5. **Sistema de Verificación por Código QR o PIN** ⭐⭐
**Implementación sugerida:**
- Generar código único de 6 dígitos al crear el pedido
- Mostrar código al estudiante en "Mis Pedidos"
- Cafetería solicita código antes de entregar
- Validar código antes de marcar como entregado

**Campos adicionales en `orders`:**
```javascript
{
  codigoRecogida: "ABC123", // Generado aleatoriamente
  codigoVerificado: false
}
```

**UI:**
- Mostrar código en vista de estudiante cuando pedido está "Listo"
- Campo en vista de cafetería para ingresar código antes de confirmar entrega

### 6. **Sistema de Tiempos Límite** ⭐
**Implementación sugerida:**
- Establecer tiempo máximo para recoger pedido (ej: 30 minutos después de "Listo")
- Si no se recoge en tiempo, automáticamente:
  - Marcar como "No recogido"
  - Reducir reputación del estudiante
  - Notificar a cafetería

**Campos adicionales:**
```javascript
{
  tiempoLimiteRecogida: timestamp, // Cuando se marca como "listo" + 30 min
  recogidoATiempo: true/false
}
```

### 7. **Sistema de Pago Anticipado o Verificación de Pago** ⭐⭐⭐
**Implementación sugerida:**
- Integrar sistema de pagos (Stripe, PayPal, o sistema interno)
- Requerir pago antes de que la cafetería comience a preparar
- Si no se paga en 5 minutos, cancelar pedido automáticamente

**Flujo:**
1. Estudiante confirma pedido
2. Se muestra opción de pago
3. Si no paga en X minutos → pedido se cancela
4. Solo después de pago → pedido pasa a "Recibido"

### 8. **Sistema de Penalizaciones Progresivas** ⭐
**Implementación sugerida:**
- Primera vez: Advertencia
- Segunda vez: Bloqueo temporal de 24 horas
- Tercera vez: Bloqueo temporal de 7 días
- Cuarta vez: Revisión manual por administrador

**Campos adicionales en `users`:**
```javascript
{
  advertencias: 0,
  bloqueos: [],
  estaBloqueado: false,
  fechaDesbloqueo: null
}
```

### 9. **Sistema de Verificación de Identidad al Recoger** ⭐
**Implementación sugerida:**
- Mostrar nombre y foto del estudiante en pedido
- Cafetería puede verificar que la persona que recoge es quien hizo el pedido
- Agregar campo `fotoPerfil` en `users` collection

### 10. **Sistema de Reportes y Análisis** ⭐
**Implementación sugerida:**
- Dashboard para superadmin con:
  - Estudiantes con más pedidos no recogidos
  - Cafeterías más afectadas
  - Tendencias temporales
- Permite identificar problemas sistemáticos

## Priorización de Implementación

### Fase 1 (Implementar ahora) 🔴
1. ✅ Confirmación de entrega (YA IMPLEMENTADO)
2. ⭐ Límite de pedidos pendientes (Fácil de implementar)
3. ⭐ Sistema de calificaciones básico (Fácil de implementar)

### Fase 2 (Mediano plazo) 🟡
4. ⭐ Sistema de tiempos límite
5. ⭐ Código de verificación QR/PIN

### Fase 3 (Largo plazo) 🟢
6. ⭐⭐ Sistema de pagos
7. ⭐ Sistema de penalizaciones avanzado
8. ⭐ Sistema de reportes

## Consideraciones Éticas

- **Transparencia:** Los estudiantes deben saber las reglas antes de hacer pedidos
- **Apelaciones:** Debe haber un proceso para apelar penalizaciones incorrectas
- **Graduación:** Las penalizaciones deben ser proporcionales y dar oportunidades de mejora
- **Privacidad:** La información de estudiantes debe ser manejada con cuidado

## Recomendación Inmediata

Para empezar, implementar:
1. **Límite de pedidos pendientes** (más fácil y efectivo)
2. **Sistema de calificaciones básico** (disuasivo)

Estas dos soluciones juntas deberían reducir significativamente los pedidos falsos sin complicar demasiado la experiencia del usuario.

