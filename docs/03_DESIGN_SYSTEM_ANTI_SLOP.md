# 03 — Estándar de Diseño Visual y UX: BestoPay

**Nombre oficial del producto:** **BestoPay**  
**Propósito:** Fuente de verdad para todos los agentes de Antigravity. Garantiza una interfaz minimalista en negro y escala de grises, estados tipo semáforo estrictos y redacción natural de producto real.

---

## 1. Reglas de Redacción y Anti-AI-Slop (INVIOLABLES)

Todo agente de UI tiene **estrictamente prohibido**:
1. **Cero textos técnicos o meta-etiquetas de IA en la interfaz:** Nunca mostrar etiquetas como *"UX v2"*, *"Boceto"*, *"Menú Demo"*, *"Ticket IA"*, *"Webhook"*, *"Mobile-first"* o *"v1.0"* en pantallas visibles para meseros o comensales. Todo texto debe leerse como una aplicación real en producción.
2. **Cero guiones en textos visibles de la UI:** Evitar por completo guiones cortos (`-`), guiones medios (`–`) y rayas (`—`) en títulos, subtítulos, etiquetas, botones, folios o mensajes visibles. Usar puntos, dos puntos o separación visual con espaciado.
3. **Cero estética genérica de IA:** Prohibido usar degradados morados/azules/neón, glassmorphism excesivo, emojis como iconos o gráficas falsas. Usar exclusivamente iconos de **`lucide-react`** (`strokeWidth={1.75}`).

---

## 2. Dirección Estética: Minimalismo Monocromático + Semáforo de Estados

Interfaz limpia, sobria y de alto contraste en **negro, blanco y escala de grises**. El color se reserva **exclusivamente** para el semáforo operativo de mesas y pagos (rojo, amarillo, verde).

### Paleta de Color (Tokens Exactos en `globals.css`)
```css
:root {
  /* Superficies (Escala de grises neutra) */
  --bg-canvas: #FAFAFA;
  --bg-card: #FFFFFF;
  --bg-subtle: #F4F4F5;
  --border-subtle: #E4E4E7;

  /* Tinta y acciones principales */
  --text-primary: #09090B;
  --text-secondary: #52525B;
  --text-muted: #71717A;
  --brand-primary: #09090B;
  --brand-hover: #27272A;

  /* Semáforo estricto de estados */
  --status-open: #DC2626;          /* Rojo: Abierta / Pendiente */
  --status-open-bg: #FEF2F2;
  --status-partial: #A16207;       /* Amarillo: En proceso / Pago parcial */
  --status-partial-border: #EAB308;
  --status-partial-bg: #FEFCE8;
  --status-paid: #15803D;          /* Verde: Pagada */
  --status-paid-border: #16A34A;
  --status-paid-bg: #F0FDF4;
}
```

### Tipografía
- **Títulos y marca:** `Plus Jakarta Sans` (pesos `600`, `700`, `tracking-tight`).
- **Cuerpo e interfaz:** `DM Sans` o `Inter` (pesos `400`, `500`, `600`).
- **Precios, totales y folios:** Clase obligatoria **`font-mono tabular-nums`** (`JetBrains Mono`) para alineación perfecta en montos (`$2.00`, `$150.00`).

---

## 3. Reglas de UX y Layout por Vista

### A. Vista Comensal (`/mesa/[slug]`)
- Contenedor centrado `max-w-md mx-auto min-h-dvh bg-[#FAFAFA] pb-36`.
- **Selector de modo de división:** Toggle segmentado al inicio: **"Por platillo"** vs **"Partes iguales"** (`÷ 2`, `÷ 3`, `÷ 4`, `÷ 5`).
- **Inicio siempre en cero:** 0 platillos preseleccionados al abrir la cuenta, con acceso explícito **"Pagar toda la mesa"**.
- **Botón "Dividir platillo" táctil:** Pill independiente (`min-h-[32px] px-3 rounded-lg bg-[#F4F4F5]`) con ícono `Users`, separado del checkbox para evitar toques accidentales.
- **Salida de emergencia:** Enlace discreto al final: **"¿Algo no cuadra en tu cuenta? Avisar al mesero"**, que dispara alerta amarilla en vivo en `/admin`.
- **Barra inferior fija:** Selector de propina (`0%`, `10%`, `15%`), total en `tabular-nums` y botón negro sólido (`bg-[#09090B] text-white min-h-[52px]`).
- **Sheet de Pago:**
  - Pestaña 1: **Notificación Push** con campo de celular formateado automáticamente (`222 198 4510`) y memoria local.
  - Pestaña 2: **Código QR** con botón **"Guardar QR para mi banco"** y contador de 2:00 min.
- **Comprobante final:** Tarjeta limpia tipo recibo con folio alfanumérico sin guiones (ej. `BP49A2B1`) y estado verde **"Cuenta pagada"** cuando el saldo llega a `$0.00`.

### B. Vista Mesero (`/admin`)
- Layout limpio `max-w-6xl mx-auto px-6 py-6 bg-[#FAFAFA]`.
- **Cabecera operativa:** Nombre del restaurante + 3 métricas reales: **Mesas abiertas**, **Cobrado hoy** y **Ahorro en comisiones**.
- **Semáforo de mesas:** Tarjetas blancas con borde izquierdo de 4px en rojo (`#DC2626`), amarillo (`#EAB308`) o verde (`#16A34A`).
- **Protección en cobro manual:** El botón **"Efectivo"** requiere doble toque (`Efectivo` → `¿Confirmar $2.00?` durante 4 segundos) para evitar registros por error.
- **Acciones limpias:** **"Escanear comanda"**, **"Nueva cuenta"** y **"QR de mesa"**.
