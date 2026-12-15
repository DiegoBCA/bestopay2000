# 01 — Especificación de Arquitectura, Estructura y Reglas de Dominio

**Proyecto:** BestoPay *(prohibido incluir "CoDi" o "pey" en la marca por reglas de Hackatón México 2026)*  
**Propósito:** Fuente única de verdad para todos los agentes de Antigravity sobre la estructura del repositorio, límites de archivos por agente, máquinas de estado y variables de entorno.

---

## 1. Stack Tecnológico Obligatorio (Sin Desviaciones)

- **Framework:** Next.js 15 (App Router) con TypeScript (`strict: true`).
- **Estilos:** Tailwind CSS + `lucide-react` para iconos + `qrcode.react` (o `qrcode`) para renderizar QR + `sonner` para toasts.
- **Validación:** `zod` en todas las rutas API.
- **Base de datos y tiempo real:** Supabase (`@supabase/supabase-js`) con PostgreSQL y Supabase Realtime.
- **Pagos:** API REST productiva de `pey` (`https://api.pey.mx`) + verificación criptográfica de webhooks (`standardwebhooks` o HMAC-SHA256 conforme a Standard Webhooks).
- **IA (Escaneo de comanda):** `@google/genai` (Gemini Vision) en ruta server-side.
- **Despliegue:** Vercel (HTTPS automático para webhooks de `pey`).

---

## 2. Estructura de Carpetas y Propiedad por Agente

Para evitar conflictos al correr agentes en paralelo, **cada agente solo puede crear o editar los archivos asignados a su ola**:

```text
bestopay/
├── docs/
│   ├── 00_CONTEXTO_CODI_2026.md
│   ├── 01_SPEC_ARQUITECTURA_Y_ESTRUCTURA.md
│   ├── 02_CONTRATOS_DATOS_Y_API.md
│   ├── 03_DESIGN_SYSTEM_ANTI_SLOP.md
│   ├── 04_ESTANDARES_CALIDAD_Y_QA.md
│   ├── 05_PROMPTS_ORQUESTACION_ANTIGRAVITY.md
│   ├── 06_MOTION_Y_CRAFT_SKILLS.md
│   └── PRD_plan_maestro.md
├── supabase/
│   ├── schema.sql                       # [Ola 0 - Arquitecto]
│   └── seed_demo.sql                    # [Ola 0 - Arquitecto]
├── src/
│   ├── types/
│   │   └── domain.ts                    # [Ola 0 - Arquitecto] Contratos TS compartidos
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts                # [Ola 0 - Arquitecto] Cliente browser (Realtime)
│   │   │   └── server.ts                # [Ola 0 - Arquitecto] Cliente service_role (API)
│   │   ├── pey/
│   │   │   ├── client.ts                # [Ola 1A - Backend Pagos] Llamadas QR y Push a pey
│   │   │   └── webhook.ts               # [Ola 1A - Backend Pagos] Verificación Standard Webhooks
│   │   ├── ai/
│   │   │   └── ticket-parser.ts         # [Ola 1B - Agente IA] Extracción JSON de comandas
│   │   └── format.ts                    # [Ola 0 - Arquitecto] Formateo MXN, celular y fechas
│   ├── app/
│   │   ├── layout.tsx                   # [Ola 0 - Arquitecto] Fuentes, Toaster y metadata
│   │   ├── globals.css                  # [Ola 0 - Arquitecto] Tokens monocromáticos y semáforo
│   │   ├── page.tsx                     # [Ola 2B - UI Mesero] Inicio BestoPay -> /admin o /mesa/mesa-4
│   │   ├── admin/
│   │   │   └── page.tsx                 # [Ola 2B - UI Mesero] Panel de mesas en vivo
│   │   ├── mesa/
│   │   │   └── [slug]/
│   │   │       └── page.tsx             # [Ola 2A - UI Comensal] Experiencia móvil de pago
│   │   └── api/
│   │       ├── tables/
│   │       │   ├── route.ts             # [Ola 1A - Backend] GET/POST mesas
│   │       │   └── [id]/
│   │       │       ├── items/route.ts   # [Ola 1A - Backend] POST ítems
│   │       │       ├── reset/route.ts   # [Ola 1A - Backend] POST nueva cuenta limpia
│   │       │       ├── manual-pay/route.ts # [Ola 1A - Backend] Pago efectivo/tarjeta
│   │       │       └── scan-ticket/route.ts # [Ola 1B - Agente IA] Escaneo foto comanda
│   │       ├── items/
│   │       │   └── [id]/
│   │       │       └── split/route.ts   # [Ola 1A - Backend] Dividir ítem en N partes
│   │       ├── payments/
│   │       │   └── create/route.ts      # [Ola 1A - Backend] Crear cobro CoDi QR o Push
│   │       └── webhooks/
│   │           └── pey/route.ts         # [Ola 1A - Backend] Recibir confirmación pey
│   └── components/
│       ├── ui/                          # [Ola 0 - Arquitecto] Primitivos (Button, Badge, Card)
│       ├── mesa/                        # [Ola 2A - UI Comensal] Componentes de comensal
│       │   ├── ItemSelectorList.tsx
│       │   ├── SplitItemModal.tsx
│       │   ├── TipSelector.tsx
│       │   ├── PaymentSheet.tsx         # Flujo Push + QR descargable
│       │   └── ReceiptPaidCard.tsx      # Recibo tipo ticket térmico "Cuenta liquidada"
│       └── admin/                       # [Ola 2B - UI Mesero] Componentes de restaurante
│           ├── TableStatusGrid.tsx
│           ├── TableDetailDrawer.tsx
│           ├── QuickAddMenu.tsx
│           ├── TicketUploadButton.tsx
│           └── TableQrModal.tsx
├── .env.example                         # [Ola 0 - Arquitecto]
└── package.json
```

---

## 3. Variables de Entorno (`.env.example`)

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL="https://TU_PROYECTO.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="tu_anon_key"
SUPABASE_SERVICE_ROLE_KEY="tu_service_role_key_SOLO_SERVER"

# API de pey (Producción - https://portal.pey.mx)
PEY_API_BASE_URL="https://api.pey.mx"
PEY_API_KEY="tu_api_key_productiva_SOLO_SERVER"
PEY_WEBHOOK_SECRET="whsec_tu_secreto_de_webhook_SOLO_SERVER"

# IA para escaneo de tickets (Gemini Vision)
GEMINI_API_KEY="tu_gemini_api_key_SOLO_SERVER"

# URL pública de la app (para generar QR de mesas)
NEXT_PUBLIC_APP_URL="https://tu-app.vercel.app"
```

**Regla estricta de seguridad:** Ninguna variable sin prefijo `NEXT_PUBLIC_` puede importarse en componentes con `'use client'`.

---

## 4. Máquinas de Estado y Reglas de Negocio Inviolables

### A. Estado de `order_items`
- `available` → El ítem está libre y cualquier comensal en la mesa puede seleccionarlo.
- `reserved` → Un comensal inició un cobro CoDi sobre este ítem. Tiene `reserved_until = now() + 120 segundos` y `payment_id` asignado.
  - **Regla de liberación automática:** Cualquier lectura o intento de reserva trata un ítem con `status = 'reserved'` y `reserved_until < now()` como **`available`** (liberando el bloqueo si el pago expiró).
- `paid` → Estado terminal. Confirmado por webhook de `pey` o por pago manual del mesero. Nunca regresa a `available`.

### B. Estado de `payments`
- `pending` → Cobro creado en `pey` (QR o Push), esperando webhook.
- `paid` → Confirmado por webhook firmado de `pey` (o pago manual). Guarda `transaction_id` y `paid_at`.
- `expired` / `failed` → El cobro expiró o falló; sus `order_items` vuelven a `available`.

### C. Estado de `tables` (Semáforo del Mesero)
Recalculado automáticamente en servidor tras cada alta de ítem o confirmación de pago:
- `open` (Rojo) → Ningún ítem pagado aún (o saldo pagado = 0).
- `partial` (Ámbar) → Al menos 1 ítem pagado, pero aún quedan ítems `available` o `reserved`.
- `paid` (Verde) → Todos los ítems de la mesa (al menos 1) están en `paid`. Se establece `closed_at = now()`.

### D. Regla de Cálculo en Servidor
El cliente **NUNCA** envía el subtotal ni el total a cobrar. El cliente solo envía `itemIds: string[]` y `tipAmount: number` (o `tipPercent`). El servidor consulta los precios reales en PostgreSQL, verifica que todos los ítems estén disponibles, calcula `totalAmount = sum(item.price) + tipAmount` y envía ese monto exacto al API de `pey`.
