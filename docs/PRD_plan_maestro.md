# PRD y Plan Maestro — Pago en Mesa Sin Espera con CoDi (`pey` API)

*Documento de especificación de producto, arquitectura técnica y plan de ejecución — Hackatón México 2026*  
*Fecha: 14 de diciembre de 2026 | Cierre de entrega: 15 de diciembre de 2026*  
*Nombre oficial del proyecto: **BestoPay** (sin "CoDi" ni "pey" por reglas del hackatón)*

---

## 1. Resumen Ejecutivo y Propuesta de Valor

### El problema
En restaurantes, cafeterías y bares en México, cerrar una cuenta en grupo es el peor momento de la experiencia:
- Los comensales esperan entre 10 y 20 minutos por el ticket y después por la terminal bancaria.
- Si alguien necesita retirarse antes, dividir su parte complica la cuenta de la mesa.
- El restaurante pierde rotación de mesas y paga entre **3% y 3.6% en comisiones** por cada cobro con tarjeta (muchas veces incluso sobre la propina), además de esperar T+1/T+2 días por su dinero.

### La solución
Una plataforma web ligera (sin descargar app) basada en un **QR fijo por mesa** conectado en tiempo real al **API de CoDi de `pey`**:
1. El mesero abre la cuenta de la mesa en un panel rápido (tocando el menú o **tomando foto al ticket/comanda con IA** para cargar los platillos en 3 segundos).
2. Cada comensal escanea el QR de la mesa desde su celular, selecciona sus platillos (o divide un platillo compartido en fracciones), agrega propina y paga al instante con **CoDi** vía **Notificación Push** o **QR descargable**.
3. Al confirmarse el webhook firmado de `pey`, los platillos se marcan como **Pagados** en vivo tanto en los celulares de la mesa como en el panel del mesero.
4. Cuando el saldo llega a **$0**, la mesa cambia automáticamente a **"Cuenta liquidada — pueden retirarse"** y se libera en el panel del restaurante.

### Modo secundario (crecimiento orgánico sin integración)
El mismo lector de tickets con IA permite usar el **Modo Amigos**: en cualquier restaurante no afiliado, alguien toma foto al ticket, comparte el enlace a la mesa y cada persona paga su parte por CoDi al anfitrión al instante y sin comisiones.

---

## 2. Viabilidad de Negocio y Ventaja Competitiva

### Comparativa frente al mercado actual en México
| Aspecto | Terminal tradicional (Clip / Banco) | Apps QR con tarjeta (Sirvo, Last.app) | Nuestra solución (CoDi + `pey`) |
| :--- | :--- | :--- | :--- |
| **Comisión por transacción** | ~3.0% – 3.6% + IVA | ~3.0% – 3.6% + tarifa por uso | **$0 (0% comisión)** |
| **Comisión sobre propina** | Sí (reduce ingreso real del mesero) | Frecuentemente sí | **$0** |
| **Disponibilidad del dinero** | 24 a 72 horas hábiles | 24 a 72 horas hábiles | **Inmediata 24/7 directo a cuenta bancaria** |
| **Hardware / Cambio de POS** | Requiere terminal física | Suele requerir migración o POS propio | **Cero hardware; opera encima del POS actual** |
| **Espera para dividir cuenta** | Alta (pasar tarjeta por tarjeta) | Baja | **Nula (cada quien paga en paralelo)** |

### Matemáticas de ahorro y monetización (Modelo SaaS)
- **Ejemplo real**: Un restaurante que cobra **$150,000 MXN/mes** en pagos digitales gasta entre **$4,500 y $5,500 MXN/mes** en comisiones bancarias.
- **Nuestro precio SaaS**: Suscripción fija de **$499 MXN/mes por sucursal** (sin comisiones por transacción).
- **Retorno inmediato**: El restaurante ahorra más de **$4,000 MXN al mes** desde el primer mes, recupera mesas más rápido y elimina capturas de pantalla falsas.
- **Expansión futura (upsells)**: Facturación CFDI en 1 clic tras el pago, invitación automática a dejar reseña en Google Maps al liquidar la mesa y conectores nativos a POS (SoftRestaurant, Parrot).

---

## 3. Diseño UX Blindado y Mitigación de Riesgos

### Solución a la "trampa del QR en el mismo celular"
Cuando el comensal ya abrió la cuenta en su celular al escanear el QR de la mesa, **no puede escanear otro QR en su propia pantalla**. Solución obligatoria de doble canal:
1. **Canal principal — Notificación Push de CoDi (`pey`)**: El comensal captura su número celular de 10 dígitos, `pey` envía la solicitud push directo a su app bancaria, la autoriza y regresa a la pantalla ya confirmada.
2. **Canal alternativo — QR CoDi descargable / compartible**: Se genera el QR dinámico de `pey` con dos botones:
   - *"Guardar QR para abrir en mi banco"* (aprovechando que las Circulares 9/2026 y 10/2026 vigentes desde el 14 de diciembre de 2026 obligan a todas las apps bancarias a leer QR desde galería).
   - *"Mostrar QR para que alguien más escanee"* (útil si un familiar en la mesa paga desde otro teléfono).

### Mitigación de los 4 riesgos operativos
1. **Concurrencia / Doble pago**: Al generar un cobro sobre uno o más ítems, estos pasan a estado `reserved` con `reserved_until = now() + 2 min`. Nadie más puede seleccionarlos mientras el pago está en curso. Si llega el webhook de confirmación, pasan a `paid`; si vence el tiempo, regresan a `available`.
2. **Platillos compartidos**: Cualquier ítem se puede dividir en $N$ fracciones iguales (ej. *Nachos al centro ÷ 3*), creando sub-ítems pagables de forma independiente.
3. **Salidas sin pagar ("perro muerto")**:
   - Semáforo en vivo en la Vista Mesero: **Rojo** (abierta con saldo), **Amarillo** (pagos parciales recibidos), **Verde** (100% liquidada + alerta visual/sonora).
   - **Recibo / Pase de mesa liquidada** con folio `transactionId` de `pey` para mostrar si el personal lo solicita.
4. **Pagos mixtos y propinas**:
   - Selector rápido de propina (`0%`, `10%`, `15%`, `Otro`) desglosado aparte del consumo para el corte del mesero.
   - Botón en Vista Mesero para marcar un ítem como *"Pagado en efectivo/tarjeta"* si algún comensal no usa banca móvil.

---

## 4. Arquitectura Técnica

### Stack recomendado (velocidad máxima para < 24 h)
- **Frontend + API Routes**: **Next.js (App Router)** + **TypeScript** + **Tailwind CSS**.
- **Despliegue**: **Vercel** (URL HTTPS pública instantánea lista para recibir webhooks productivos de `pey`).
- **Base de datos + Tiempo real**: **Supabase** (PostgreSQL + Supabase Realtime para sincronizar Vista Mesero y Vista Comensal sin recargar).
- **Pagos CoDi**: **API REST de `pey`** (`https://api.pey.mx`) + verificación criptográfica con **Standard Webhooks**.
- **IA (Escaneo de ticket/comanda)**: **Gemini API (Vision)** para convertir la foto de un ticket en un arreglo JSON de `{ nombre, precio, cantidad }`.

### Flujo de integración con el API de `pey`
- **Entorno**: Producción (`https://api.pey.mx` / `https://portal.pey.mx`). Permite pruebas reales desde **$0.01 MXN** con bancos reales.
- **Generar QR CoDi**:
  ```http
  POST https://api.pey.mx/codi/qr
  Authorization: Bearer <PEY_API_KEY>
  Content-Type: application/json

  {
    "amount": 5.00,
    "concept": "Mesa 4 - Tacos y Agua",
    "expiration": 120,
    "numRef": "40012"
  }
  ```
- **Generar Notificación Push CoDi**: Usar el endpoint equivalente de notificación push documentado en `docs.pey.mx` con el celular de 10 dígitos del comensal y la misma estructura de referencia (`numRef`).
- **Webhook entrante (`/api/webhooks/pey`)**:
  - Validar la firma usando el secreto de webhook configurado en `portal.pey.mx` (**Standard Webhooks**).
  - Procesar el evento `codi.qr.payment_received` (y el equivalente de push):
    ```json
    {
      "amount": 5.00,
      "apiKeyId": "...",
      "codiQrId": "...",
      "concept": "Mesa 4 - Tacos y Agua",
      "datePaid": 1790724818,
      "numRef": "40012",
      "transactionId": "...",
      "type": "codi.qr.payment_received"
    }
    ```
  - En una sola transacción SQL: marcar `payments.status = 'paid'`, actualizar todos los `order_items` ligados a `status = 'paid'`, recalcular el saldo de la mesa y actualizar `tables.status` (`partial` o `paid`).

### Endpoints internos del backend
- `GET /api/tables` — Lista mesas activas con totales y estado (Vista Mesero).
- `POST /api/tables/[id]/items` — Agrega uno o varios ítems a la mesa.
- `POST /api/tables/[id]/scan-ticket` — Recibe imagen de ticket, llama a IA de visión y devuelve/inserta ítems.
- `POST /api/items/[id]/split` — Divide un ítem en $N$ fracciones.
- `POST /api/payments/create` — Valida disponibilidad, bloquea ítems por 2 min, llama al API de `pey` (QR o Push) y guarda registro `pending`.
- `POST /api/webhooks/pey` — Valida firma Standard Webhooks, confirma pago y dispara actualización en tiempo real vía Supabase.
- `POST /api/tables/[id]/manual-pay` — Marca ítems como pagados en efectivo/tarjeta desde la Vista Mesero.

---

## 5. Modelo de Datos (PostgreSQL / Supabase)

```sql
-- 1. Restaurantes (listo para multi-sucursal)
create table restaurants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  created_at timestamptz default now()
);

-- 2. Mesas activas
create table tables (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid references restaurants(id) on delete cascade,
  table_number text not null,
  qr_slug text unique not null,
  status text not null default 'open' check (status in ('open', 'partial', 'paid')),
  created_at timestamptz default now(),
  closed_at timestamptz
);

-- 3. Pagos (CoDi vía pey o pago manual en efectivo/tarjeta)
create table payments (
  id uuid primary key default gen_random_uuid(),
  table_id uuid references tables(id) on delete cascade,
  payer_name text,
  method text not null check (method in ('codi_qr', 'codi_push', 'cash', 'card')),
  subtotal_amount numeric(10,2) not null,
  tip_amount numeric(10,2) not null default 0,
  total_amount numeric(10,2) not null,
  pey_codi_id text,
  num_ref text,
  transaction_id text,
  status text not null default 'pending' check (status in ('pending', 'paid', 'expired', 'failed')),
  created_at timestamptz default now(),
  paid_at timestamptz
);

-- 4. Platillos / Ítems de la cuenta
create table order_items (
  id uuid primary key default gen_random_uuid(),
  table_id uuid references tables(id) on delete cascade,
  name text not null,
  price numeric(10,2) not null,
  status text not null default 'available' check (status in ('available', 'reserved', 'paid')),
  reserved_until timestamptz,
  payment_id uuid references payments(id) on delete set null,
  created_at timestamptz default now()
);

create index idx_order_items_table on order_items(table_id);
create index idx_payments_pey_codi_id on payments(pey_codi_id);
```

*Nota: Habilitar **Supabase Realtime** sobre las tablas `tables`, `order_items` y `payments` para que cualquier cambio tras el webhook se refleje al instante en todas las pantallas abiertas.*

---

## 6. Plan de Ejecución (Ruta Crítica hasta el 15 de diciembre)

### Fase 1 — Configuración y prueba real con `pey` (Primeros 45 min)
- [ ] Crear cuenta en `portal.pey.mx`, vincular cuenta bancaria (o usar cuenta de pruebas productiva de `pey`) y generar API key + Webhook Secret.
- [ ] Validar 1 cobro real de **$0.01 MXN** con `curl` y confirmar recepción del webhook.
- [ ] Definir el nombre final del proyecto (sin "CoDi" ni "pey").

### Fase 2 — Base de datos y backend de pagos (Horas 1 a 4)
- [ ] Crear proyecto en Supabase, ejecutar el SQL de las 4 tablas y activar Realtime.
- [ ] Inicializar proyecto Next.js + Tailwind y desplegar versión inicial en Vercel para tener URL HTTPS fija.
- [ ] Implementar `/api/payments/create` (con bloqueo de ítems por 2 min + soporte QR y Push) y `/api/webhooks/pey` (con verificación Standard Webhooks y actualización atómica de ítems y mesa).

### Fase 3 — Interfaces Mesero y Comensal (Horas 4 a 9)
- [ ] **Vista Mesero (`/admin`)**: Tarjetas de mesas con semáforo en vivo, alta rápida de platillos (con menú demo de precios bajos $1–$3 MXN), botón de foto de ticket con IA, generador/vista de QR por mesa y corte de propinas.
- [ ] **Vista Comensal (`/mesa/[slug]`)**: Lista en tiempo real de platillos, selección individual o división de ítem compartido, selector de propina, flujo de pago Push + QR descargable y pantalla final de **"Cuenta liquidada"** con recibo y folio.

### Fase 4 — Pruebas reales en producción (Horas 9 a 12)
- [ ] Probar escenario 1: Comensal A se retira antes, selecciona 1 ítem + propina y paga con dinero real ($1 MXN); verificar actualización en vivo en Vista Mesero y en el celular del Comensal B.
- [ ] Probar escenario 2: Comensal B intenta seleccionar un ítem reservado por A (confirmar bloqueo de concurrencia).
- [ ] Probar escenario 3: Comensal B paga el resto; confirmar transición a **"Cuenta liquidada"** y alerta en Vista Mesero.

### Fase 5 — Video y Entrega en Portal (Horas 12 a 15 — antes del cierre)
- [ ] Grabar **video de máximo 3 minutos** en pantalla dividida (Panel Mesero + Celular Comensal):
  - `0:00 – 0:20`: El problema real en restaurantes en México.
  - `0:20 – 0:50`: Creación de cuenta (o escaneo de ticket) y QR de mesa.
  - `0:50 – 2:20`: **Cobro real CoDi con `pey`** (pago parcial de quien se va antes + pago final) mostrando el webhook actualizando ambas pantallas en vivo.
  - `2:20 – 3:00`: Ahorro del 0% de comisión para negocios + escalabilidad.
- [ ] Subir entrega temprana al portal de Hackatón México (se puede editar hasta el cierre).

---

## 7. Checklist de Entregables Obligatorios (Hackatón México 2026)

- [ ] **Nombre del proyecto** (sin "CoDi" ni "pey" como marca oficial).
- [ ] **Descripción del proyecto** (máx. 500 palabras, detallando cómo usa el API de `pey`).
- [ ] **Demo Pública** viva en URL accesible sin invitación (con credenciales de prueba si hay login en `/admin`).
- [ ] **Video de demostración** (máx. 3 minutos, público o accesible por enlace, mostrando un cobro CoDi real de principio a fin y la reacción al webhook).
- [ ] **Instrucciones de prueba** (máx. 1,000 palabras).
- [ ] **Declaración de componentes previos/terceros** y **lista final de integrantes**.
- [ ] **Seguridad**: Verificar que ninguna API key ni secreto de webhook esté expuesto en el repositorio ni en código cliente.
