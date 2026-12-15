# 05 — Serie de Prompts para Orquestar Agentes en Antigravity (BestoPay)

**Cómo usar este documento:**  
1. Todos los documentos base viven en `docs/` (`01` a `06` + `PRD_plan_maestro.md`).  
2. Ejecuta los prompts en el orden de las **Olas**.  
3. **Ola 1A y Ola 1B** pueden correr **en paralelo**; **Ola 2A y Ola 2B** también pueden correr **en paralelo** porque sus archivos no se cruzan.

---

## OLA 0 — Agente Arquitecto (Secuencial — Base de BestoPay)

> **Prompt para copiar en Antigravity:**
```text
Actúa como Arquitecto Principal de Software para BestoPay. Lee obligatoriamente:
- docs/01_SPEC_ARQUITECTURA_Y_ESTRUCTURA.md
- docs/02_CONTRATOS_DATOS_Y_API.md
- docs/03_DESIGN_SYSTEM_ANTI_SLOP.md
- docs/06_MOTION_Y_CRAFT_SKILLS.md

Tu tarea es inicializar la base del proyecto BestoPay en Next.js 15 (App Router, TypeScript strict, Tailwind CSS) y crear ÚNICAMENTE los archivos marcados como [Ola 0 - Arquitecto]:
1. Instala dependencias: @supabase/supabase-js, zod, lucide-react, qrcode.react, standardwebhooks, @google/genai, sonner.
2. Crea supabase/schema.sql y supabase/seed_demo.sql con los contratos de docs/02_CONTRATOS_DATOS_Y_API.md (usando nombres de restaurante y platillos reales sin la palabra "Demo" en textos visibles).
3. Crea src/types/domain.ts exactamente con los tipos compartidos del contrato.
4. Crea src/lib/supabase/client.ts (browser con anon key) y src/lib/supabase/server.ts (server-only con service_role key).
5. Crea src/lib/format.ts (formateo de moneda MXN tabular, formato de celular "222 198 4510" y utilidades de tiempo).
6. Configura src/app/layout.tsx con fuentes Plus Jakarta Sans, DM Sans y JetBrains Mono (next/font/google), Toaster de sonner y metadata de BestoPay; configura src/app/globals.css con los tokens exactos monocromáticos negro/grises y semáforo estricto (Rojo #DC2626, Amarillo #EAB308, Verde #16A34A) de docs/03_DESIGN_SYSTEM_ANTI_SLOP.md.
7. Crea primitivos limpios en src/components/ui/ (Button.tsx, Badge.tsx, Card.tsx) respetando el estándar minimalista negro/grises, áreas táctiles >= 44px, curvas ease-out < 200ms de docs/06_MOTION_Y_CRAFT_SKILLS.md, cero degradados, cero emojis y cero tarjetas anidadas.
8. Crea .env.example con las variables exactas de la spec.

No implementes rutas API ni páginas de negocio todavía. Al terminar, ejecuta `npx tsc --noEmit` y verifica 0 errores.
```

---

## OLA 1A — Agente Backend y Pagos `pey` (En paralelo con Ola 1B)

> **Prompt para copiar en Antigravity:**
```text
Actúa como Ingeniero Backend Senior especializado en pagos y webhooks para BestoPay. Lee obligatoriamente:
- docs/01_SPEC_ARQUITECTURA_Y_ESTRUCTURA.md
- docs/02_CONTRATOS_DATOS_Y_API.md
- docs/04_ESTANDARES_CALIDAD_Y_QA.md

Tu alcance se limita EXCLUSIVAMENTE a los archivos marcados como [Ola 1A - Backend]:
1. src/lib/pey/client.ts: Cliente tipado para el API productivo de pey (POST /codi/qr y endpoint de notificación push con PEY_API_KEY en Authorization Bearer).
2. src/lib/pey/webhook.ts: Verificación criptográfica de Standard Webhooks usando el raw body y PEY_WEBHOOK_SECRET.
3. src/app/api/tables/route.ts (GET con resumen de totales + liberación de reservas expiradas; POST para crear mesa).
4. src/app/api/tables/[id]/items/route.ts (POST para agregar ítems y recalcular estado de mesa).
5. src/app/api/tables/[id]/reset/route.ts (POST para abrir una cuenta limpia en la mesa con platillos iniciales listos para probar sin fricción).
6. src/app/api/items/[id]/split/route.ts (POST para dividir un ítem available en N partes exactas al centavo).
7. src/app/api/payments/create/route.ts (validación Zod, soporte a pago por platillos seleccionados O abono en partes iguales, cálculo de montos 100% en servidor, bloqueo de concurrencia de 120s con 409 Conflict si algún ítem no está disponible, llamada a pey QR o Push).
8. src/app/api/webhooks/pey/route.ts (verificación de firma, idempotencia total por status='paid' / transaction_id, actualización atómica de payment, order_items y recálculo de tables.status a open, partial o paid).
9. src/app/api/tables/[id]/manual-pay/route.ts (pago manual en efectivo/tarjeta desde mesero).

No toques archivos de UI ni scan-ticket. Al terminar, ejecuta `npx tsc --noEmit` y entrega un resumen de endpoints y comandos curl de prueba.
```

---

## OLA 1B — Agente IA Escáner de Comandas (En paralelo con Ola 1A)

> **Prompt para copiar en Antigravity:**
```text
Actúa como Ingeniero de IA Aplicada para BestoPay. Lee obligatoriamente:
- docs/01_SPEC_ARQUITECTURA_Y_ESTRUCTURA.md
- docs/02_CONTRATOS_DATOS_Y_API.md
- docs/04_ESTANDARES_CALIDAD_Y_QA.md

Tu alcance se limita EXCLUSIVAMENTE a los archivos marcados como [Ola 1B - Agente IA]:
1. src/lib/ai/ticket-parser.ts: Usa @google/genai (Gemini Vision con GEMINI_API_KEY server-side) con salida estructurada JSON para extraer de la foto de una comanda o ticket un arreglo de `{ name: string, price: number }` (ignorando totales, subtotales, propinas sugeridas, RFC o encabezados; si un renglón dice "3 Tacos Pastor $90", conviértelo en 3 ítems individuales de $30 para facilitar el pago dividido).
2. src/app/api/tables/[id]/scan-ticket/route.ts: Acepta multipart/form-data (campo `file`, máx 5MB, jpeg/png/webp) o JSON base64, valida con Zod, llama a ticket-parser.ts y devuelve `{ extractedItems }` listos para que el mesero revise y confirme.

No modifiques otros endpoints ni archivos de UI. Al terminar, ejecuta `npx tsc --noEmit`.
```

---

## OLA 2A — Agente UI Comensal BestoPay (En paralelo con Ola 2B)

> **Prompt para copiar en Antigravity:**
```text
Actúa como Product Designer y Frontend Engineer Senior para BestoPay. Lee obligatoriamente:
- docs/01_SPEC_ARQUITECTURA_Y_ESTRUCTURA.md
- docs/02_CONTRATOS_DATOS_Y_API.md
- docs/03_DESIGN_SYSTEM_ANTI_SLOP.md
- docs/06_MOTION_Y_CRAFT_SKILLS.md

Tu alcance se limita EXCLUSIVAMENTE a la Vista Comensal [Ola 2A - UI Comensal]:
- src/app/mesa/[slug]/page.tsx
- src/components/mesa/ItemSelectorList.tsx
- src/components/mesa/SplitItemModal.tsx
- src/components/mesa/TipSelector.tsx
- src/components/mesa/PaymentSheet.tsx
- src/components/mesa/ReceiptPaidCard.tsx

Requisitos obligatorios:
1. Estándar BestoPay: minimalismo en negro (#09090B) y escala de grises (#FAFAFA, #FFFFFF, #F4F4F5, #E4E4E7). Color reservado exclusivamente al semáforo de estados (Abierta rojo #DC2626, En proceso amarillo #EAB308, Pagada verde #16A34A).
2. Reglas de copy y craft: CERO guiones (-, –, —) en textos visibles, CERO emojis, CERO textos técnicos o de prueba ("Demo", "UX", "Webhook", "IA"), todo input con <label> visible y cero tarjetas anidadas.
3. UX obligatoria:
   - Toggle "Por platillo" vs "Partes iguales" (÷ 2, ÷ 3, ÷ 4, ÷ 5).
   - La cuenta SIEMPRE inicia con 0 platillos seleccionados + botón explícito "Pagar toda la mesa".
   - Botón táctil "Dividir platillo" (>= 32px alto, área táctil cómoda) separado del checkbox.
   - Botón discreto "¿Algo no cuadra en tu cuenta? Avisar al mesero" conectado al estado de alerta de la mesa.
4. Tiempo real + respaldo: Suscríbete a Supabase Realtime Y agrega polling de respaldo cada 3 segundos mientras PaymentSheet esté abierto para garantizar transición instantánea al comprobarse el pago.
5. PaymentSheet con doble canal (Notificación Push con celular formateado "222 198 4510" guardado en localStorage + Código QR descargable), animación de entrada en 200ms con cubic-bezier(0.165, 0.84, 0.44, 1) usando solo transform y opacity.
6. ReceiptPaidCard limpio tipo recibo con folio alfanumérico sin guiones (ej. BP49A2B1) y estado "Cuenta pagada" al llegar a $0.00.

No modifiques archivos de /admin ni rutas API. Al terminar, ejecuta `npx tsc --noEmit` y verifica visualmente en ancho 390px.
```

---

## OLA 2B — Agente UI Mesero BestoPay (En paralelo con Ola 2A)

> **Prompt para copiar en Antigravity:**
```text
Actúa como Product Designer y Frontend Engineer Senior para BestoPay. Lee obligatoriamente:
- docs/01_SPEC_ARQUITECTURA_Y_ESTRUCTURA.md
- docs/02_CONTRATOS_DATOS_Y_API.md
- docs/03_DESIGN_SYSTEM_ANTI_SLOP.md
- docs/06_MOTION_Y_CRAFT_SKILLS.md

Tu alcance se limita EXCLUSIVAMENTE a la Vista Mesero y Home [Ola 2B - UI Mesero]:
- src/app/page.tsx (inicio sobrio de BestoPay con accesos directos a Panel de Mesas `/admin` y Mesa 4 `/mesa/mesa-4`)
- src/app/admin/page.tsx
- src/components/admin/TableStatusGrid.tsx
- src/components/admin/TableDetailDrawer.tsx
- src/components/admin/QuickAddMenu.tsx
- src/components/admin/TicketUploadButton.tsx
- src/components/admin/TableQrModal.tsx

Requisitos obligatorios:
1. Estándar BestoPay: negro (#09090B) y escala de grises (#FAFAFA, #FFFFFF, #F4F4F5, #E4E4E7) con semáforo estricto (Abierta rojo #DC2626, En proceso amarillo #EAB308, Pagada verde #16A34A). Modo Operate: precisión y contención sin gráficas falsas.
2. Reglas de copy y craft: CERO guiones (-, –, —) en textos visibles, CERO emojis, CERO palabras de prueba o IA ("Demo", "IA", "Webhook", "UX"), cero tarjetas anidadas y todos los precios con font-mono tabular-nums.
3. Tiempo real: Suscríbete a Supabase Realtime para actualizar semáforo, saldos, propinas y alertas de "Mesa X solicita revisión de cuenta" con botón "Atendido".
4. Cabecera con 3 KPIs reales: Mesas abiertas, Cobrado hoy y Ahorro en comisiones.
5. QuickAddMenu con botones de 1 clic ("Agregar a la cuenta") + botón "Escanear comanda" + botón "Nueva cuenta" (llamando a `/api/tables/[id]/reset`) + botón "QR de mesa".
6. Protección de cobro manual: El botón "Efectivo" exige doble toque ("Efectivo" -> "¿Confirmar $2.00?" por 4 segundos) antes de llamar a `/api/tables/[id]/manual-pay`.

No modifiques archivos de /mesa/[slug] ni rutas API. Al terminar, ejecuta `npx tsc --noEmit` y verifica visualmente en anchos 768px y 1440px.
```

---

## OLA 3 — Agente QA, Seguridad y Pulido Final (Secuencial)

> **Prompt para copiar en Antigravity:**
```text
Actúa como Staff QA, Design Engineer y Security Auditor para BestoPay. Lee:
- docs/03_DESIGN_SYSTEM_ANTI_SLOP.md
- docs/04_ESTANDARES_CALIDAD_Y_QA.md
- docs/06_MOTION_Y_CRAFT_SKILLS.md

Audita todo el repositorio completo:
1. Ejecuta `npx tsc --noEmit` y `npm run build`. Corrige cualquier error de tipado, importación server/client o build.
2. Audita seguridad: confirma que PEY_API_KEY, PEY_WEBHOOK_SECRET, SUPABASE_SERVICE_ROLE_KEY y GEMINI_API_KEY nunca aparezcan en código cliente ni hardcodeadas.
3. Audita pagos y webhooks: verifica firma Standard Webhooks sobre raw body, idempotencia total en `/api/webhooks/pey`, cálculo de montos 100% en servidor y bloqueo 409 Conflict en `/api/payments/create`.
4. Audita copy y diseño (impeccable + taste-skill + emilkowalski):
   - Busca y elimina cualquier guion (-, –, —), emoji o palabra técnica ("Demo", "UX", "IA", "Webhook") en textos visibles de la UI.
   - Verifica que ninguna animación supere 300ms ni anime height/width/padding/margin.
   - Verifica contraste WCAG AA, <label> en todos los inputs y cero scroll horizontal en 390px, 768px y 1440px.
   - Confirma que el nombre BestoPay no incluya "CoDi" ni "pey" como marca propia.
5. Entrega un reporte breve de auditoría y los pasos exactos para probar un cobro real de $0.01 MXN en producción con pey.
```
