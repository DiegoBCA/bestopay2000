# BestoPay

**Cobro inteligente en mesa para restaurantes en México**, integrado con **CoDi (Banxico)** mediante la API productiva de **pey** (`https://api.pey.mx`), con **$0 de comisión por transacción** y **liquidación SPEI inmediata** directo a la cuenta bancaria del comercio.

---

## Enlaces en producción

- **Demo en vivo:** https://bestopay2000.vercel.app
- **Vista Comensal (Mesa demo):** https://bestopay2000.vercel.app/mesa/mesa-4
- **Panel de Mesero (Realtime + Escáner IA):** https://bestopay2000.vercel.app/admin
- **Video demo:** https://youtu.be/s6F79wzwtOg
- **Repositorio en GitHub:** https://github.com/DiegoBCA/bestopay2000
- **Documentación en PDF (entregables):**
  - [Documentación Técnica y Arquitectura](./entregables/BestoPay_Documentacion_Tecnica_y_Arquitectura.pdf)
  - [Servicios de Terceros e Instrucciones de Prueba](./entregables/BestoPay_Servicios_Terceros_e_Instrucciones_de_Prueba.pdf)

---

## Integración productiva con pey (CoDi)

BestoPay opera directamente contra el entorno productivo de **pey** (`https://api.pey.mx`) utilizando autenticación Bearer en servidor (`PEY_API_KEY`):

1. **Generación de cobros CoDi (`POST /api/payments/create`):**
   - **Código QR CoDi (`codi_qr`):** invoca `POST /codi/qr` con `expiration: 360` segundos y `generateImage: true`, devolviendo la imagen PNG base64 descargable para lectura desde galería o cámara en apps bancarias.
   - **Notificación Push CoDi (`codi_push`):** invoca `POST /codi/pn` con `expiration: 360` segundos al número celular de 10 dígitos del comensal.
2. **Cálculo de montos 100% en servidor:** el cliente únicamente envía `itemIds` (o `equalParts`) y `tipAmount`. El servidor consulta los precios reales en PostgreSQL, calcula subtotal y total exactos y los envía a `pey`.
3. **Bloqueo optimista de concurrencia (`360 s`):** al iniciar un cobro por platillos, los `order_items` pasan a estado `reserved` con `reserved_until = now() + 360s`. Cualquier intento simultáneo por otro comensal recibe `409 Conflict`, y si el cobro expira sin pagarse los platillos regresan automáticamente a `available`.
4. **Webhooks verificados e idempotentes (`POST /api/webhooks/pey`):**
   - Valida criptográficamente las cabeceras `webhook-id`, `webhook-timestamp` y `webhook-signature` sobre el `rawBody` usando `standardwebhooks` y `PEY_WEBHOOK_SECRET`.
   - Procesa eventos `codi.qr.payment_received` y `codi.pn.payment_received`, buscando el pago por `transaction_id`, `pey_codi_id` (`codiQrId` / `codiPnId`) o `num_ref`.
   - Garantiza idempotencia total (si `payment.status === 'paid'`, responde `200 OK` sin duplicar cambios), liquida los platillos, recalcula el estado de la mesa (`open`, `partial`, `paid`) y dispara actualizaciones en vivo por Supabase Realtime.

---

## Stack y servicios de terceros

- **Framework y UI:** Next.js 15 (App Router), React 19, TypeScript (`strict: true`), Tailwind CSS, `lucide-react`, `qrcode.react` y `sonner`.
- **Validación:** `zod` en todas las rutas API y salidas estructuradas.
- **Base de datos y tiempo real:** Supabase (PostgreSQL + Supabase Realtime sobre `tables`, `order_items` y `payments` + canal Broadcast para alertas de mesa).
- **Pagos CoDi en producción:** API REST de **pey** (`https://api.pey.mx`) y verificación con `standardwebhooks`.
- **Escaneo de comandas con IA:** Google Gemini (`@google/genai`, modelo `gemini-3.5-flash-lite`) en `POST /api/tables/[id]/scan-ticket` para extraer platillos y precios individuales desde fotografía.
- **Despliegue:** Vercel (HTTPS público para recepción de webhooks productivos).

---

## Cómo probar en producción

### 1. Flujo Comensal (`/mesa/mesa-4`)
1. Abre https://bestopay2000.vercel.app/mesa/mesa-4 desde tu celular o navegador.
2. Elige el modo **"Por platillo"** (o **"Partes iguales"** `÷ 2` a `÷ 5`). También puedes tocar **"Dividir platillo"** en cualquier consumo compartido para partirlo en fracciones exactas al centavo.
3. Selecciona uno o varios platillos, agrega propina (`0%`, `10%`, `15%` u **"Otro"**) y pulsa **"Pagar"**.
4. Elige **Notificación al celular** (captura un celular de 10 dígitos) o **Código QR** (descarga el PNG o escanéalo desde otra app bancaria).
5. Al autorizar el pago real en tu app bancaria, el webhook de `pey` actualiza la mesa en tiempo real y muestra el recibo con folio `BP...` y estado **"Cuenta pagada"** cuando el saldo llega a `$0.00`.

### 2. Flujo Mesero (`/admin`)
1. Abre https://bestopay2000.vercel.app/admin para ver el semáforo en vivo de todas las mesas (**Abierta** en rojo, **En proceso** en amarillo, **Pagada** en verde), los KPIs del día y el ahorro acumulado en comisiones.
2. Haz clic en **"Abrir cuenta"** sobre cualquier mesa para:
   - Agregar platillos en 1 clic o usar **"Escanear comanda"** subiendo la foto de un ticket para revisar y confirmar los platillos detectados.
   - Registrar pagos en **"Efectivo"** o **"Tarjeta"** con protección de confirmación por doble toque.
   - Usar **"Nueva cuenta"** (`POST /api/tables/[id]/reset`) para reiniciar la mesa al instante con platillos iniciales listos para una nueva prueba.
3. Si un comensal pulsa **"¿Algo no cuadra en tu cuenta? Avisar al mesero"** en `/mesa/mesa-4`, aparecerá una alerta amarilla en vivo en `/admin` con el botón **"Atendido"**.

---

## Variables de entorno

Configura estas variables en `.env.local` (y en el panel de Vercel) tomando como referencia [`.env.example`](./.env.example). Nunca expongas llaves secretas en código cliente:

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

---

## Autoría y aviso

Desarrollado desde cero por **Diego Bedolla Carrillo** para el **Hackatón México 2026**.

BestoPay es un proyecto independiente que utiliza la infraestructura de **CoDi** a través del API de **pey**; no es un producto oficial de pey ni del Banco de México.
