# 06 — Estándar de Animación, Microinteracciones y Craft (BestoPay)

*Destilado práctico de `emilkowalski/skills`, `pbakaus/impeccable` y `leonxlnx/taste-skill`, adaptado específicamente a BestoPay (modo operativo para restaurantes y comensales).*

---

## 1. Reglas de Animación y Motion (Base: `emilkowalski/skills`)

### Principios obligatorios
1. **Animar solo con propósito:** Cada transición debe comunicar cambio de estado, feedback táctil o continuidad espacial. Nunca agregar animaciones decorativas en acciones que el mesero o comensal repite decenas de veces.
2. **Tope estricto de 300 ms:** Ninguna animación de interfaz en BestoPay puede superar los `300ms`.
3. **Solo propiedades aceleradas por GPU:** Animar únicamente `transform` y `opacity`. **Prohibido** animar `height`, `width`, `padding`, `margin` o `top/left`.
4. **Curvas correctas (nunca `ease-in` al entrar):**
   - Entrada de elementos, modales y bottom sheets: `cubic-bezier(0.165, 0.84, 0.44, 1)` (ease-out fuerte).
   - Cambios de color/fondo en botones: `120ms ease`.
   - **Nunca escalar desde `scale(0)`:** Los modales y popovers entran desde `scale(0.96)` + `opacity: 0` → `scale(1)` + `opacity: 1`.

### Tabla de tiempos exactos para BestoPay
| Componente | Duración | Curva / Comportamiento |
| :--- | :--- | :--- |
| Checkbox, botón, selección de propina | `120ms` | `ease` (feedback táctil `active:scale-[0.98]`) |
| Modal de dividir platillo / QR de mesa | `180ms` | `cubic-bezier(0.165, 0.84, 0.44, 1)` desde `scale(0.96)` |
| Bottom Sheet de pago (`PaymentSheet`) | `200ms` | `cubic-bezier(0.165, 0.84, 0.44, 1)` sincronizado con el overlay |
| Toast de confirmación (`sonner`) | `200ms` | Deslizar y descartar sobre el mismo eje |
| Cambio de estado semáforo (Rojo → Amarillo → Verde) | `180ms` | Transición limpia de color y barra de progreso |

### Reglas táctiles para móvil (Vista Comensal)
- **Área táctil mínima de `44×44px`** en todo botón interactivo (usar padding o pseudo-elemento `::before` invisible si el ícono visual es menor).
- **Evitar *phantom hovers* en celular:** Encapsular estilos `:hover` en `@media (hover: hover) and (pointer: fine)` cuando se escriba CSS personalizado.
- **Respetar `prefers-reduced-motion`:** Desactivar desplazamientos y rebotes, dejando solo fundidos cortos de opacidad (`120ms`).
- **Librerías recomendadas:** `sonner` para toasts y `vaul` (o sheet ligero con CSS `transform`) para el panel inferior de pago.

---

## 2. Reglas de Craft Operativo (Base: `pbakaus/impeccable`)

1. **Modo `Operate` (no `Persuade`):** BestoPay es una herramienta de cobro en vivo, no un sitio promocional. La calidad se mide en precisión, contención visual, velocidad y claridad inmediata.
2. **El Brief Manda:** Respetar sin excepción la paleta monocromática (`#FAFAFA`, `#FFFFFF`, `#09090B`) y el semáforo estricto (Rojo `#DC2626`, Amarillo `#EAB308`, Verde `#16A34A`).
3. **Checklist Anti-Slop en cada componente:**
   - **Cero tarjetas anidadas** (*card inside card inside card*). Máximo un nivel de contenedor con borde `1px solid #E4E4E7`.
   - **Todo `<input>` lleva `<label>` visible** (jamás depender solo del `placeholder`).
   - **Jerarquía de encabezados limpia:** No saltar de `h1` a `h3`.
   - **Estados completos (`harden`):** Toda vista debe contemplar estado cargando (skeleton limpio en gris `#F4F4F5`), estado vacío (ej. mesa sin platillos aún) y estado de error con mensaje humano y botón de reintentar.
   - **Copy limpio (`clarify`):** Mensajes cortos, directos, en español natural de México, sin tecnicismos ni guiones.

---

## 3. Calibración y Verificación en Navegador (Base: `leonxlnx/taste-skill`)

### Dials fijados para BestoPay
- `DESIGN_VARIANCE`: **2 / 10** (estructura limpia, predecible y alineada).
- `MOTION_INTENSITY`: **3 / 10** (microinteracciones precisas < 200 ms, cero efectos de scroll ni WebGL).
- `VISUAL_DENSITY`: **4 / 10** en `/mesa/[slug]` (espacioso para celular) y **6 / 10** en `/admin` (compacto para ver todas las mesas).

### Compuerta de verificación visual antes de cerrar cada Ola de UI
Antes de dar por terminada una pantalla, inspeccionar en navegador real en **3 anchos exactos**:
- **`390px`** (celular del comensal): Cero scroll horizontal, margen lateral mínimo de `16px`, barra inferior fija sin tapar el último platillo ni el botón de avisar al mesero.
- **`768px`** (tablet del mesero): Grid de mesas equilibrado, botones táctiles cómodos.
- **`1440px`** (desktop/caja): Columnas alineadas con márgenes simétricos y cero espacios muertos grandes.
- **Linter manual de copy:** Confirmar **0 guiones (`-`, `–`, `—`)**, **0 emojis** y **0 palabras de debug/demo** en textos visibles.
