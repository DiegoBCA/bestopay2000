# CoDi (Cobro Digital) y las Nuevas Regulaciones de Pagos Digitales en México (2026)

*Documento base de referencia — Actualizado al 14 de diciembre de 2026*

---

## 1. ¿Qué es CoDi (Cobro Digital)?

**CoDi** es la plataforma desarrollada por el **Banco de México (Banxico)** sobre la infraestructura del **SPEI** (Sistema de Pagos Electrónicos Interbancarios) para realizar cobros y pagos electrónicos al instante, las 24 horas del día, los 7 días de la semana, directo entre cuentas bancarias y **sin comisiones por transacción** ni para quien paga ni para quien cobra.

### ¿Cómo funciona?
A diferencia de una transferencia tradicional (donde el pagador debe teclear una CLABE de 18 dígitos), CoDi opera bajo un esquema de **mensajes de cobro**:

1. **Generación del cobro**: El comercio o cobrador crea una solicitud de pago mediante un **código QR** (estático en mostrador o dinámico por venta con monto, concepto y referencia precargados), tecnología **NFC** o una **notificación push** a distancia (por ejemplo, a través de un enlace o número celular).
2. **Autorización**: El pagador escanea el QR o recibe la notificación en la app de su banco, verifica los datos y autoriza la transferencia.
3. **Liquidación y confirmación inmediata**: Los fondos se transfieren al instante vía SPEI (o mismo banco) y ambas partes reciben confirmación inmediata del pago.

### Límites, costos y rol de desarrolladores
- **Comisiones**: $0 MXN por regla de Banxico tanto para usuarios como para comercios.
- **Límite por operación**: Tope general de **1,500 UDIS** por mensaje de cobro (con supuestos ampliados en las reglas del SPEI de hasta **6,000 UDIS**).
- **Terceros desarrolladores**: Banxico permite que terceros desarrollen software con **funcionalidad de cobro** (generación de mensajes de cobro, QR y recepción de confirmaciones/webhooks a través de infraestructura compatible o APIs de terceros participantes), mientras que la ejecución del pago desde cuentas bancarias corresponde exclusivamente a los participantes del SPEI.

---

## 2. Nuevas regulaciones en vigor (2026)

En México confluyen **dos instrumentos regulatorios distintos** que impulsan la adopción masiva de pagos digitales y que conviene diferenciar claramente:

| Norma | Publicación y vigencia | Sujetos obligados | Alcance principal |
| :--- | :--- | :--- | :--- |
| **Circulares 9/2026 y 10/2026 de Banxico** | Publicadas en el DOF el 17 de junio de 2026. **Fecha límite de cumplimiento: 14 de diciembre de 2026.** | Bancos, SOFOMES reguladas y participantes directos e indirectos del SPEI. | Homologación obligatoria de la experiencia de usuario en apps móviles para transferencias SPEI, DiMo y CoDi. |
| **Ley de Economía Digital para Pagos Digitales y Electrónicos** | Publicada en el DOF el 4 de noviembre de 2026. **Vigente desde el 5 de noviembre de 2026.** | Autoridades de los tres órdenes de gobierno, entidades financieras y proveedores de bienes o servicios. | Marco legal general para pagos digitales, CURP Digital/Expediente Digital Ciudadano, sectores exclusivos digitales y facultad para QR en terminales. |

---

## 3. Circulares 9/2026 y 10/2026 de Banxico (Plazo límite: 14 de diciembre de 2026)

La **Circular 9/2026** modifica las Reglas del SPEI (Circular 14/2017) y la **Circular 10/2026** actualiza las disposiciones aplicables a instituciones de crédito. Ambas hacen obligatorias las *Guías para la homologación de la experiencia de usuario en transferencias electrónicas de fondos a través de dispositivos móviles*.

### ¿Por qué era necesario este cambio?
Aunque CoDi superaba los **21.8 millones de cuentas validadas** (datos a septiembre de 2025), apenas acumulaba **17.8 millones de pagos** en seis años de operación. El principal freno era la fricción: cada banco escondía CoDi y las transferencias en menús distintos y con flujos incompatibles.

### Cambios obligatorios en todas las apps bancarias
- **Acceso directo visible**: Un botón o acceso identificado como *"Transferencias"* (o acceso directo a CoDi) en la pantalla de inicio de sesión y en la pantalla principal, sin tener que buscar en submenús.
- **Unificación de identificadores**: La CLABE de 18 dígitos y la tarjeta de 16 dígitos siguen vigentes, pero todas las apps deben facilitar el envío mediante **número celular de 10 dígitos vinculado (DiMo)** y **lectura de códigos QR (CoDi)** (escaneando con cámara o cargando desde galería).
- **QR automático para recibir**: Las apps deben mostrar automáticamente un código QR generado con la CLABE de la cuenta principal o favorita del usuario, sin pasos adicionales.
- **Cuenta Nivel 2 Bis**: Creada en junio de 2026 para pequeños comercios, permite recibir hasta **15,000 UDIS al mes** y puede abrirse en línea sin RFC.

### Las 4 etapas obligatorias para transferir desde el celular
Todas las apps bancarias deben estructurar el envío de dinero en un flujo uniforme de cuatro pasos:

1. **Inicio**: Acceso directo y visible a la función de transferencias desde la pantalla principal.
2. **Ingreso de información**: Captura del beneficiario mediante CLABE, tarjeta de débito, número celular vinculado (DiMo) o lectura de código QR (CoDi), con datos precargados cuando aplique.
3. **Revisión y autorización**: Pantalla obligatoria previa a la confirmación que muestre claramente el monto, nombre del beneficiario (puede aparecer parcialmente oculto), cuenta de destino, institución financiera receptora y cuenta de origen.
4. **Notificación y comprobante**: Confirmación clara del estado (*enviado*, *rechazado*, *en revisión*), clave de rastreo y enlace directo al **Comprobante Electrónico de Pago (CEP)** en transferencias interbancarias (o folio de autorización en operaciones del mismo banco).

---

## 4. Ley de Economía Digital para Pagos Digitales y Electrónicos

Publicada en el DOF el **4 de noviembre de 2026** (vigente desde el 5 de noviembre de 2026), establece el marco legal nacional para la digitalización de pagos y trámites:

- **Gobierno y trámites**: Obliga a los tres órdenes de gobierno a habilitar infraestructura para recibir medios de pago digitales y electrónicos en trámites y servicios.
- **Identidad digital financiera**: Reconoce la **CURP Digital** y el **Expediente Digital Ciudadano** con plena validez jurídica para la contratación digital de servicios financieros.
- **Sectores estratégicos (Artículo 13 y 14)**: Faculta a la **SHCP** para determinar sectores estratégicos o actividades relevantes en los que los pagos digitales podrán ser la única forma de pago, con transición gradual. Ante contingencias técnicas que impidan recibir pagos digitales, el Artículo 15 garantiza el derecho a pagar en efectivo o cheque.
- **QR en terminales punto de venta (Artículo 19)**: Faculta conjuntamente a **Banxico y a la CNBV** para exigir que quienes operan terminales punto de venta (TPV) para tarjetas también acepten pagos con código QR bajo especificaciones técnicas de Banxico.

### Qué NO hace todavía la regulación (aclaraciones clave)
- **No prohíbe el efectivo** de forma general ni impone nuevos impuestos por cobrar con transferencia o QR.
- **El plazo del 14 de diciembre aplica a bancos y participantes del SPEI**, no impone multas directas a comercios que aún no cobren con QR.
- **El QR obligatorio en terminales físicas (Art. 19)** es una facultad de Banxico y CNBV; todavía requiere la publicación de regulación secundaria con plazos y especificaciones.

---

## 5. Oportunidades para construir herramientas sobre CoDi

Con la homologación bancaria del 14 de diciembre, el lado del pagador finalmente se estandariza. Esto abre espacio inmediato para soluciones de software enfocadas en comercios y personas:

- **Cobros con QR dinámico y enlaces de pago**: Sustituir el intercambio manual de CLABEs por cobros exactos (monto, referencia y expiración) integrados en checkouts web, WhatsApp, POS o kioscos.
- **Conciliación automática por webhooks**: Eliminar la validación manual por "capturas de pantalla" reaccionando en tiempo real a webhooks de confirmación de pago para liberar pedidos, emitir recibos o facturar (CFDI).
- **Experiencias donde el 0% de comisión cambia el modelo de negocio**: Micropagos, propinas, pagos divididos, venta directa en comunidad, suscripciones locales, eventos y negocios de margen estrecho donde el 3%–4% de comisión de tarjeta hace inviable el cobro digital.
