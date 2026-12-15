# 04 — Estándares de Calidad, Seguridad y QA

**Propósito:** Checklist obligatoria que todo agente debe cumplir antes de marcar una tarea como terminada y compuerta final antes de grabar el video y subir la entrega al portal de Hackatón México 2026.

---

## 1. Estándares de Código (Reglas No Negociables)

1. **TypeScript estricto:** `tsc --noEmit` debe pasar con **0 errores**. Prohibido usar `any` (usar `unknown` + validación con `zod`).
2. **Validación en bordes:** Toda ruta API valida `req.json()` con `zod` y responde `400 Bad Request` con mensajes claros en español si falta algún campo.
3. **Cero confianza en montos del cliente:** El monto enviado al API de `pey` siempre se calcula en el servidor consultando los precios reales en Supabase.
4. **Webhooks idempotentes y verificados:**
   - Siempre verificar firma criptográfica con `PEY_WEBHOOK_SECRET` sobre el raw body.
   - Reenviar el mismo webhook 2 veces seguidas debe devolver `200 OK` sin duplicar pagos ni corromper el estado de la mesa.
5. **Manejo de errores real:** Ningún `catch` silencioso. Registrar errores en consola de servidor (`console.error` con contexto sin imprimir llaves secretas) y mostrar mensajes humanos en la UI.
6. **Seguridad de credenciales:**
   - `PEY_API_KEY`, `PEY_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` y `GEMINI_API_KEY` jamás se exponen al cliente ni se suben a Git (`.env.local` en `.gitignore`).

---

## 2. Matriz de Pruebas QA (Ejecutar Antes de Grabar Video)

| # | Escenario de Prueba | Resultado Esperado |
| :--- | :--- | :--- |
| **QA-01** | Compilación limpia (`npm run build`) | 0 errores de TypeScript, lint o build de Next.js. |
| **QA-02** | Creación de mesa y alta de ítems en `/admin` | La mesa aparece con semáforo Rojo y su QR apunta a `${NEXT_PUBLIC_APP_URL}/mesa/[slug]`. |
| **QA-03** | División de platillo compartido (`÷ 3`) | Un ítem de `$3.00` se reemplaza por 3 ítems de `$1.00` (`available`) y la suma coincide al centavo. |
| **QA-04** | Concurrencia (2 celulares en la misma mesa) | Celular A genera cobro por Ítem X → en Celular B el Ítem X cambia en vivo a *"Pagándose ahora..."* y no se puede seleccionar. |
| **QA-05** | Expiración de reserva | Si A no paga en 2 minutos, Ítem X vuelve a estar seleccionable (`available`). |
| **QA-06** | **Pago real con `pey` en producción (QR)** | Pagar `$1.00 MXN` desde app bancaria real → llega webhook firmado → Ítem X pasa a `paid` en < 3 segundos en ambos celulares y en `/admin`. |
| **QA-07** | **Pago real con `pey` en producción (Push)** | Enviar notificación push a celular de 10 dígitos → autorizar en app bancaria → webhook actualiza en vivo. |
| **QA-08** | Liquidación total de mesa | Al pagar el último ítem, la mesa pasa a Verde (`paid`), muestra el recibo **"Mesa liquidada"** con folio `transactionId` y actualiza el contador de ahorro en `/admin`. |
| **QA-09** | Idempotencia de webhook | Reenviar el mismo payload de webhook a `/api/webhooks/pey` → responde `200 OK` sin alterar montos ni generar error. |
| **QA-10** | Escaneo de ticket con IA | Subir foto clara de un ticket → devuelve lista JSON editable de platillos y precios para cargar en la mesa. |
| **QA-11** | Responsive 375px (iPhone SE / Android) | Sin scroll horizontal, botones de al menos 48–52px de alto y barra inferior fija sin tapar el último ítem. |

---

## 3. Compuerta de Cumplimiento — Hackatón México 2026

Verificar cada punto antes del cierre del **15 de diciembre de 2026**:
- [ ] El nombre del proyecto **NO** contiene "CoDi" ni "pey" como marca propia (en la descripción sí se explica que *"usa CoDi mediante el API de pey"*).
- [ ] La **Demo Pública** (URL de Vercel) carga sin invitación y funciona en **ambiente productivo** de `pey`.
- [ ] Si `/admin` tiene protección o login, incluir credenciales claras en las instrucciones de prueba (recomendación para el hackatón: dejar `/admin` accesible directo con botón de "Reiniciar Mesa Demo" para que el jurado pruebe sin fricción).
- [ ] El **video de máximo 3 minutos** muestra un cobro real de principio a fin (generación de cobro CoDi → pago desde banco → reacción automática en pantalla por webhook).
- [ ] Descripción ≤ 500 palabras, instrucciones de prueba ≤ 1,000 palabras y declaración de componentes de terceros listas en el portal.
