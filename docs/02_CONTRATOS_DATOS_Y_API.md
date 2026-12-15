# 02 — Contratos de Base de Datos, Tipos TypeScript y API

**Propósito:** Contrato técnico estricto entre Frontend, Backend, Supabase y el API de `pey`. Ningún agente puede renombrar campos, rutas o tipos aquí definidos.

---

## 1. Esquema SQL (`supabase/schema.sql`)

```sql
-- Extensiones necesarias
create extension if not exists "pgcrypto";

-- 1. Restaurantes
create table if not exists restaurants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  created_at timestamptz not null default now()
);

-- 2. Mesas
create table if not exists tables (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  table_number text not null,
  qr_slug text unique not null,
  status text not null default 'open' check (status in ('open', 'partial', 'paid')),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

-- 3. Pagos
create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references tables(id) on delete cascade,
  payer_name text,
  method text not null check (method in ('codi_qr', 'codi_push', 'cash', 'card')),
  subtotal_amount numeric(10,2) not null check (subtotal_amount >= 0),
  tip_amount numeric(10,2) not null default 0 check (tip_amount >= 0),
  total_amount numeric(10,2) not null check (total_amount > 0),
  pey_codi_id text,
  num_ref text unique,
  transaction_id text unique,
  status text not null default 'pending' check (status in ('pending', 'paid', 'expired', 'failed')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

-- 4. Ítems de orden por mesa
create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references tables(id) on delete cascade,
  name text not null,
  price numeric(10,2) not null check (price > 0),
  status text not null default 'available' check (status in ('available', 'reserved', 'paid')),
  reserved_until timestamptz,
  payment_id uuid references payments(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Índices
create index if not exists idx_tables_qr_slug on tables(qr_slug);
create index if not exists idx_order_items_table_id on order_items(table_id);
create index if not exists idx_payments_table_id on payments(table_id);
create index if not exists idx_payments_pey_codi_id on payments(pey_codi_id);

-- Habilitar Realtime en Supabase
alter publication supabase_realtime add table tables;
alter publication supabase_realtime add table order_items;
alter publication supabase_realtime add table payments;
```

### Datos semilla iniciales (`supabase/seed_demo.sql`)
Usar montos reales bajos ($1.00 a $3.00 MXN) para probar con dinero real en `pey`, usando nombres de restaurante y platillos reales (sin la palabra "Demo" en textos visibles):

```sql
insert into restaurants (id, name, slug)
values ('11111111-1111-1111-1111-111111111111', 'La Esquina del Taco', 'la-esquina-del-taco')
on conflict (slug) do nothing;

insert into tables (id, restaurant_id, table_number, qr_slug, status)
values
  ('22222222-2222-2222-2222-222222222221', '11111111-1111-1111-1111-111111111111', 'Mesa 4', 'mesa-4', 'open'),
  ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Mesa 7', 'mesa-7', 'open')
on conflict (qr_slug) do nothing;

insert into order_items (table_id, name, price, status)
values
  ('22222222-2222-2222-2222-222222222221', 'Orden de Tacos al Pastor', 2.00, 'available'),
  ('22222222-2222-2222-2222-222222222221', 'Agua de Horchata 1L', 1.00, 'available'),
  ('22222222-2222-2222-2222-222222222221', 'Guacamole al Centro', 3.00, 'available'),
  ('22222222-2222-2222-2222-222222222221', 'Gringa de Sirloin', 2.00, 'available');
```

---

## 2. Tipos Compartidos (`src/types/domain.ts`)

```ts
export type TableStatus = 'open' | 'partial' | 'paid';
export type ItemStatus = 'available' | 'reserved' | 'paid';
export type PaymentMethod = 'codi_qr' | 'codi_push' | 'cash' | 'card';
export type PaymentStatus = 'pending' | 'paid' | 'expired' | 'failed';

export interface Restaurant {
  id: string;
  name: string;
  slug: string;
}

export interface TableRecord {
  id: string;
  restaurant_id: string;
  table_number: string;
  qr_slug: string;
  status: TableStatus;
  created_at: string;
  closed_at: string | null;
}

export interface OrderItem {
  id: string;
  table_id: string;
  name: string;
  price: number;
  status: ItemStatus;
  reserved_until: string | null;
  payment_id: string | null;
  created_at: string;
}

export interface PaymentRecord {
  id: string;
  table_id: string;
  payer_name: string | null;
  method: PaymentMethod;
  subtotal_amount: number;
  tip_amount: number;
  total_amount: number;
  pey_codi_id: string | null;
  num_ref: string | null;
  transaction_id: string | null;
  status: PaymentStatus;
  created_at: string;
  paid_at: string | null;
}

export interface TableSummary extends TableRecord {
  items: OrderItem[];
  payments: PaymentRecord[];
  total_bill: number;
  paid_total: number;
  remaining_total: number;
  tips_total: number;
}
```

---

## 3. Contratos de Rutas API

### `GET /api/tables`
Devuelve `{ tables: TableSummary[] }` ordenadas por `created_at desc`. Libera en memoria/BD cualquier ítem cuyo `reserved_until < now()`.

### `POST /api/tables`
Crea una mesa nueva o reinicia una mesa demo.
- **Request:** `{ restaurantId: string, tableNumber: string }`
- **Response `201`:** `{ table: TableRecord }`

### `POST /api/tables/[id]/items`
Agrega 1 o más platillos a una mesa.
- **Request:** `{ items: Array<{ name: string; price: number }> }`
- **Response `201`:** `{ items: OrderItem[] }`

### `POST /api/tables/[id]/scan-ticket`
Recibe imagen de ticket/comanda (`multipart/form-data` con campo `file` o JSON `{ imageBase64, mimeType }`), extrae platillos con Gemini Vision y opcionalmente los inserta.
- **Response `200`:**
  ```json
  {
    "extractedItems": [
      { "name": "Tacos al Pastor x3", "price": 95.00 }
    ]
  }
  ```

### `POST /api/items/[id]/split`
Divide un ítem `available` en `parts` (entero entre 2 y 8) ítems nuevos con precio redondeado a 2 decimales (el último absorbe el centavo de ajuste para que la suma sea exacta).
- **Request:** `{ parts: number }`
- **Response `200`:** `{ createdItems: OrderItem[] }`

### `POST /api/payments/create`
Endpoint crítico de cobro CoDi vía `pey`.
- **Request:**
  ```json
  {
    "tableId": "uuid",
    "itemIds": ["uuid-1", "uuid-2"],
    "tipAmount": 1.00,
    "method": "codi_qr",
    "payerName": "Diego",
    "phoneNumber": "2221234567"
  }
  ```
  *(Nota: `phoneNumber` de 10 dígitos es obligatorio únicamente cuando `method === "codi_push"`).*
- **Lógica obligatoria en servidor:**
  1. Validar con Zod.
  2. Liberar ítems expirados (`reserved_until < now()`).
  3. Verificar que todos los `itemIds` pertenezcan a `tableId` y estén `available`. Si alguno está `reserved` o `paid`, responder `409 Conflict` con `{ error: "Uno o más platillos ya están siendo pagados o fueron liquidados." }`.
  4. Calcular `subtotalAmount` en servidor y `totalAmount = subtotalAmount + tipAmount`.
  5. Generar `numRef` numérico único (hasta 7 dígitos para compatibilidad SPEI/CoDi).
  6. Llamar a `pey`:
     - Si `codi_qr`: `POST ${PEY_API_BASE_URL}/codi/qr` con `{ amount: totalAmount, concept, expiration: 120, numRef }`.
     - Si `codi_push`: llamar al endpoint push de `pey` con `{ amount: totalAmount, concept, expiration: 120, numRef, phoneNumber }` (verificar nombre exacto del campo en `docs.pey.mx` al implementar).
  7. Insertar en `payments` (`status: 'pending'`) y marcar los `order_items` como `status: 'reserved'`, `reserved_until: now + 120s`, `payment_id`.
- **Response `201`:**
  ```json
  {
    "payment": { "...PaymentRecord" },
    "codi": {
      "qrString": "...",
      "qrImageBase64": "...",
      "expiresAt": "2026-12-14T19:35:00.000Z"
    }
  }
  ```

### `POST /api/webhooks/pey`
Endpoint público HTTPS registrado en `portal.pey.mx`.
- **Headers requeridos (Standard Webhooks):** `webhook-id`, `webhook-timestamp`, `webhook-signature`.
- **Lógica obligatoria:**
  1. Leer el raw body (`await req.text()`) para verificar la firma criptográfica con `PEY_WEBHOOK_SECRET`. Si falla, responder `401 Unauthorized`.
  2. Parsear JSON. Si `type === 'codi.qr.payment_received'` (o equivalente push confirmado):
     - Buscar `payments` por `pey_codi_id` o `num_ref`.
     - **Idempotencia:** Si `payment.status === 'paid'`, responder `200 OK` inmediatamente sin duplicar cambios.
     - Actualizar `payments` (`status = 'paid'`, `transaction_id`, `paid_at = now()`).
     - Actualizar `order_items` con `payment_id = payment.id` a `status = 'paid'`.
     - Recalcular `tables.status`: si no quedan ítems sin pagar, poner `status = 'paid'` y `closed_at = now()`; si quedan ítems, poner `status = 'partial'`.
  3. Responder `200 OK` rápido (`{ received: true }`).

### `POST /api/tables/[id]/manual-pay`
Permite al mesero marcar ítems como pagados en efectivo o tarjeta.
- **Request:** `{ itemIds: string[], method: "cash" | "card", tipAmount?: number }`
- **Response `200`:** `{ payment: PaymentRecord, tableStatus: TableStatus }`
