# Cómo Crear Índices en Firestore

## Problema

Al realizar queries que combinan `where()` y `orderBy()` en Firestore, necesitas crear índices compuestos para mejorar el rendimiento.

## Solución Temporal

He modificado el código para que funcione **sin índices** ordenando los resultados manualmente en memoria. Esto funciona pero es menos eficiente.

## Crear Índices (Recomendado para Producción)

Para mejor rendimiento, crea estos índices en Firebase Console:

### Índice 1: Pedidos por Estudiante

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Selecciona tu proyecto: `unifood-4de21`
3. Ve a **Firestore Database** → **Indexes** (Índices)
4. Click en **"Create Index"** o **"Crear índice"**
5. Configura:
   - **Collection ID:** `orders`
   - **Fields to index:**
     - Campo: `studentId` | Tipo: Ascending (Ascendente)
     - Campo: `timestamp` | Tipo: Descending (Descendente)
   - **Query scope:** Collection
6. Click en **"Create"**

### Índice 2: Pedidos por Cafetería

1. En la misma sección de Índices
2. Click en **"Create Index"**
3. Configura:
   - **Collection ID:** `orders`
   - **Fields to index:**
     - Campo: `cafeteriaId` | Tipo: Ascending (Ascendente)
     - Campo: `timestamp` | Tipo: Descending (Descendente)
   - **Query scope:** Collection
4. Click en **"Create"**

## Nota

Los índices pueden tardar unos minutos en crearse. Una vez creados, el código funcionará automáticamente con mejor rendimiento (aunque ya funciona sin ellos).

## Alternativa Rápida

Firebase a veces muestra un link directo en el error de consola. Puedes hacer click en ese link y se abrirá automáticamente el formulario para crear el índice necesario.

