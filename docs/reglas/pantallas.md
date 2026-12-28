# Reglas del frontend: pantallas y componentes (detalle)

Copia textual de lo que decía CLAUDE.md hasta el 15/12/2026, ordenada por tema (paso fase_ahorro_c_front). Se lee solo cuando el paso toca este tema. Si algo de acá choca con CLAUDE.md, manda CLAUDE.md. Los números de espaciado, colores, radios y sombras salen de src/styles/tokens.css y elevation.css. Un plan con fecha nombrado acá es viejo: el plan vigente es claude/PLAN_VIGENTE.md del Project.

0. **Celular, tablet y escritorio:** Antes de cualquier cambio que dependa del ancho de pantalla (pedidos "para mobile", "para tablet", "para escritorio" o que nombren un dispositivo) leer `RESPONSIVE.md`: define los únicos tres rangos (celular `max-width: 767.98px`, tablet `768px`–`1023.98px`, escritorio `min-width: 1024px`), qué se toca en cada pedido y qué está prohibido. Manda sobre cualquier otro documento.

13. **Ciclo Financiero y Finanzas de Perfil (Fase G4, 29/10/2026):**
    - **Heurística de Reducción de Carga Cognitiva (Ley de Hick y Diseño Minimalista Nielsen #8):** Máxima densidad informativa útil, mínima carga mental. Prohibido incluir párrafos explicativos obvios o notas redundantes a pie de tarjeta (`.cardNote`). Textos directos, jerarquía visual limpia y eliminación de cajas anidadas artificiales.
    - **Layout Responsive Full-Width:** `TabFinanzas` en `PerfilPage` utiliza layout de dos columnas fluidas (`.tabGridColumns` y `.tabCol`), eliminando constricciones arbitrarias de ancho (`max-width: 680px`) para aprovechar monitores desktop de 13", 16" y 32" sin espacios muertos. Padding inferior con safe-area clearance móvil (`calc(120px + env(safe-area-inset-bottom, 20px))`) para evitar solapamiento con la barra de navegación flotante.
    - **Apple Wheel Picker Obligatorio:** Quedan terminantemente prohibidas las cuadrículas tipo bingo de 31 botones, los sliders continuos para fechas ordinales y los inputs de texto numérico para seleccionar días del mes. La selección de día ordinal (1 al 31) se realiza exclusivamente mediante el componente `AppleWheelPicker` (`UIPickerView` / Tambor Cilíndrico iOS) con inercia física, snap-to-center nativo (`scroll-snap-type: y mandatory`), soporte de arrastre de cursor en desktop (`PointerEvents` con captura), rueda de mouse/trackpad, lente de vidrio esmerilado central (*Apple Frosted Glass* de 44px) y máscara de degradé 3D superior e inferior (`mask-image: linear-gradient(...)`).
    - **Modalidades de Cobro Limpias:**
      1. *Día hábil bancario:* A la izquierda y activo por defecto. Estructurado en exactamente tres opciones sin etiquetas de marketing ("más común", "popular" eliminadas):
         - 1° opción: *1° día hábil del mes*.
         - 2° opción: *Último día hábil del mes*.
         - 3° opción: *Fila unificada sin cajas anidadas* con el resto de opciones (2° a 10° día hábil del mes y Último viernes del mes). Presenta exactamente la misma anatomía plana y limpia que las opciones 1 y 2 (círculo de radio a la izquierda, título y chevron sutil a la derecha sin contenedores, bordes ni fondos de input invasivos), abriendo un bottom sheet (`Modal variant="sheet"`) en dispositivos móviles o un popover flotante en escritorio.
      2. *Día del mes:* Con el tambor giratorio Apple. Para personas que cobran en un rango de fechas (freelancers, comisiones), se les instruye en una única línea concisa a elegir su día ancla de reinicio.
    - **Arquitectura Móvil Optimizada y Divulgación Progresiva:**
      - *Reordenamiento de Jerarquía Móvil:* En dispositivos móviles, las secciones se ordenan por prioridad de configuración: 1. Moneda de cuenta, 2. Ciclo financiero de cobro, 3. Memoria de comercios. El ciclo de cobro ya no queda sepultado debajo de listas largas.
      - *Comercios Recordados Colapsable:* En pantallas móviles (< 1024px), la sección de comercios recordados inicia colapsada como un acordeón compacto de una sola fila con chevron animado (`ChevronDown`), ahorrando más de 300px de scroll vertical y revelándose bajo demanda.
      - *Guardado Unificado (Cero duplicidad):* Eliminación de múltiples barras de guardado fragmentadas dentro de cada tarjeta. Una única barra de acción unificada gestiona y sincroniza tanto moneda como ciclo con un solo toque y feedback coordinado.
      - *Dólar y Tambor Compactos:* El selector de cotización de dólar mantiene una cuadrícula 2x2 compacta de 48px de altura (evitando apilar 4 tarjetas verticales de 300px en móviles). Orden canónico de opciones de dólar: 1. *Dólar Oficial* (seleccionado automáticamente por defecto al activar operaciones en dólares), 2. *Dólar MEP*, 3. *Dólar Blue*, 4. *Dólar Tarjeta*. Etiquetas directas y limpias sin paréntesis redundantes ("Operar también en dólares", "Dólar Oficial" sin "(BNA)"). El tambor cilíndrico Apple Wheel Picker reduce su visor a 132px (3 filas visibles exactas de 44px) en móviles para evitar ocupar la pantalla completa, con texto de cobro por rango en un único renglón sin quiebres de línea.
      - *SegmentedControl Adaptativo en Móviles (375x667 SE y pantallas angostas):* Eliminación del empaquetado forzado de etiqueta lateral con control de píldoras. En móviles, tanto `.monedaBlock` (Pesos / Dólares) como `.contingencyRow` (Si cae fin de semana: Antes / Mismo día / Después) apilan su etiqueta arriba y expanden el `SegmentedControl` a 100% de ancho con `fullWidth` y `flex-wrap: nowrap` (padding `0 var(--space-sm)`), distribuyendo el ancho equitativamente entre las opciones en un único renglón horizontal continuo sin quiebres ni saltos de línea.
    - **Compatibilidad con el Motor Backend:** Se traduce limpiamente al día ancla efectivo (`tipo: 'dia_fijo'`), garantizando integridad en `get_ciclo_fechas`, cero migraciones destructivas y compatibilidad absoluta con presupuestos y dashboards.
    - **Iconografía Unificada Sin Emojis:** Prohibición absoluta de emojis en la pestaña de finanzas. Uso exclusivo de vectores SVG del sistema unificado de íconos (`Calendar`, `Landmark`, `Clock`, `Check`, `AlertCircle`, `Coins`, `Receipt`, `Save`).

14. **Master Profile Hero Card (Fase G5, 29/10/2026):**
    - **Jerarquía y Protagonismo de Identidad (Nombre y Foto como Centro Visual):**
      1. *Avatar y Nombre Dominantes:* Avatar circular limpio (64px desktop, 54px tablet, 48px mobile; sin badges de cámara invasivos sobre el círculo; clic abre crop) y nombre de usuario en tipografía bold destacada (20px desktop, 16.5px mobile), garantizando que la identidad sea el foco visual primario. Se eliminaron definitivamente los botones de copiar email y teléfono del hero (en todos los dispositivos), manteniendo el encabezado despojado y limpio.
      2. *Alertas de Verificación Discretas (`.heroAlertsInline`):* Si existen verificaciones pendientes (`Email pendiente`, `WhatsApp pendiente`), se muestran como micro-tags compactos de 18px de altura con tipografía secundaria (11px, peso 500, ícono 10px y fondo translúcido sutil) ubicados directamente junto al nombre en `.heroTopRow`, eliminando bloques gigantes o renglones dedicados que compitan con la identidad. Si están verificados, no se muestra ningún chip.
      3. *Resumen Financiero Integrado y Sin Cajas (`.heroGlanceZone`):* Eliminación total de contenedores, tarjetas, bordes y fondos anidados. Se integra como una línea de estado limpia y tipográfica (`display: inline-flex; align-items: center; gap: 4px`) dentro de `.heroDetails`: ícono SVG de moneda (`Coins` 12px) + valor (`Pesos`, con pill `MEP` si aplica) + separador de punto (`•`) + ícono SVG de calendario (`Calendar` 12px) + ciclo (`Día 30 del mes`).
    - **Ultra-compactación Móvil y Layout de Fila Única (iPhone SE 375x667):**
      - En dispositivos móviles (< 768px), la tarjeta no se divide en dos filas ni contiene barras flotantes inferiores: el avatar se ubica a la izquierda y a su derecha se apilan en solo dos líneas compactas: 1. Nombre + micro-tag de alerta, 2. Meta-línea de moneda y ciclo.
      - *Botón de Edición Móvil:* En dispositivos móviles (< 768px), el botón de edición de datos personales oculta el texto "Editar perfil" y muestra únicamente el ícono del lápiz (`Pencil` 13px) en un botón compacto (`.editProfileHeroBtn`), optimizando el espacio horizontal al lado del nombre de usuario y badges.
      - Altura total reducida a ~72px (ahorro de más de 60px respecto a layouts previos), 100% de visibilidad above the fold, cero scroll horizontal y cero contenedores anidados.
    - **Cero símbolos de moneda redundantes:** Eliminación universal de "($)" y "(US$)" en todo el módulo de perfil, reservándolos exclusivamente dentro de los botones del selector de moneda de `TabFinanzas`.
    - **Tokens y Accesibilidad:** Uso exclusivo de tokens `--surface`, `--surface-alt`, `--border`, `--radius-modal`, `--elevation-sm`, `--space-*`, foco visible en avatar interactivo y botones, hover de escala confinado a puntero fino, y cobertura total bajo `@media (prefers-reduced-motion: reduce)`.

15. **Banners, Avisos y Botones de Cierre en Toda la Aplicación (Fase G6, 30/10/2026):**
    - **Botones de Cierre (X) Redondos Universales:** Todo botón de cierre, descarte o remoción con ícono `X` en cualquier componente, modal, drawer, banner, aviso o chip de toda la aplicación debe ser estrictamente circular (`border-radius: 50%`). La sombra y fondo de interacción (`:hover`, `:active`) de la `X` debe ser 100% redonda en toda la app. Quedan terminantemente prohibidas sombras o fondos de `X` cuadrados o rectangulares.
    - **Pila Unificada de Banners:** Todos los avisos y banners apilados en cualquier pantalla (Dashboard, Transacciones, Presupuestos, etc.) se agrupan con separación consistente `gap: var(--space-sm)` (8px), eliminando márgenes individuales desincronizados. La separación hacia el contenido principal la gestiona el contenedor con `margin-bottom: var(--space-xl)` (20px) en desktop y `var(--space-md)` (12px) en mobile.
    - **Avisos Informativos Limpios y Despojados (Sin inputs inline ni botones redundantes):**
      - Prohibido el uso de inputs inline de monto o botones invasivos que se corten o rompan el diseño responsivo dentro de banners o avisos informativos.
      - El banner presenta exclusivamente el mensaje informativo conciso ("Hace X días que no cargás nada...", "¿Cuánto tenés hoy en [Billetera]?"), ícono contextual y un botón de cierre `X` circular (`border-radius: 50%`) discreto a la derecha para descartar.
      - **Exclusión permanente de billeteras de efectivo en pregunta de saldo (01/12/2026):** La notificación/banner "¿Cuánto tenés hoy en [Billetera]?" del dashboard **nunca** se pregunta ni se muestra para billeteras de tipo efectivo (`es_efectivo === true`), solo para el resto de billeteras operativas (controlado en backend `pregunta_saldo_service.py` y en front por `esBilleteraElegiblePreguntaSaldo` en `src/utils/confianza.ts` + `AvisosConfianza.tsx`).
      - Al hacer clic sobre el cuerpo del banner o en su acción principal se abre el diálogo correspondiente (`ActualizarSaldoModal` con teclado adaptativo completo y validación sin truncamiento de dígitos, o el modal de carga de movimientos), delegando los flujos de escritura a modales espaciosos.

17. **Rediseño Unificado de Tab Seguridad y Privacidad (Fase G8, 30/10/2026 - 31/10/2026):**
    - **Arquitectura de Grilla Desktop Equilibrada:**
      - Grilla superior de dos columnas en escritorio (`min-width: 1024px`) con `align-items: stretch` para que ambas tarjetas principales tengan idéntica altura y presencia visual armónica:
        1. *Tarjeta 1 (Acceso y credenciales):* Correo electrónico con badge de estado (`Verificado` / `Pendiente`) + botón cambiar, y Contraseña con badge (`Configurada` / `Sin clave`) + botón para desplegar el formulario integrado de cambio de contraseña con validación de requisitos en tiempo real.
        2. *Tarjeta 2 (Asistente de WhatsApp):* Estado de vinculación (`Vinculado` / `No vinculado`) + botón vincular, y toggle de privacidad para auditoría del asistente con texto conciso ("Auditoría de conversaciones para optimizar las respuestas del asistente").
      - *Sección Inferior de Ancho Completo (`.bottomSection`):*
        3. *Tarjeta 3 (Dispositivos y cuenta):* Absorbe y unifica la gestión de dispositivos, exportación de datos y ciclo de vida de la cuenta, eliminando definitivamente la pestaña redundante "Zona de Peligro" y su componente obsoleto `DangerZone.tsx`.
           - Fila 1: *Cerrar sesiones activas* (botón rojo `.btnDanger` para revocar sesiones remotas).
           - Fila 2: *Descargar copia de mis datos* (botón secundario para exportación de registros).
           - Fila 3: *Eliminar cuenta definitivamente* (botón rojo `.btnDanger` que dispara `EliminarCuentaModal` con reautenticación y borrado irreversible en backend).
    - **Eliminación Definitiva de Pestaña "Zona de Peligro":**
      - La barra de navegación de `PerfilPage.tsx` queda simplificada a 3 pestañas limpias (`Finanzas & Moneda`, `Seguridad`, `Notificaciones`), eliminando el contenedor `.dangerTabWrapper`, el botón aislado de peligro y código muerto de estilos en `PerfilPage.parte1.css` y `PerfilPage.parte3.css`. En caso de recibir URL con `?tab=peligro`, redirige automáticamente a la pestaña `seguridad`.
    - **Adaptación Responsiva Móvil Estricta (iPhone SE 375x667):**
      - Textos directos y no condescendientes sin párrafos excesivos.
      - Eliminación absoluta de quiebres letra por letra en textos y badges (`word-break: normal; overflow-wrap: break-word; hyphens: none`).
      - Filas con envoltura flexible (`display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: var(--space-sm)`): el grupo de textos ocupa `flex: 1 1 180px` y los botones de acción se reposicionan fluidamente en pantallas estrechas sin estrangular las etiquetas.
      - Altura táctil mínima de 44px en botones y controles interactivos en mobile.
    - **Modularidad y Tokens Oficiales:**
      - Estilos centralizados en `TabSeguridad.module.css` usando tokens semánticos oficiales (`--surface`, `--surface-alt`, `--border`, `--text-1`, `--text-2`, `--primary`). Cero clases huérfanas y compilación estricta sin advertencias.
    - **Barra Unificada de Guardado con Estado Dirty:**
      - Integración de la barra canónica `.unifiedActionBar` al pie de la pestaña (idéntica a `TabFinanzas`), con punto ámbar (`.dirtyDotAmber`) y texto "Cambios pendientes" cuando se modifica el permiso de auditoría del asistente (`permiso_lectura_mensajes_en`), o "Preferencias al día" con botón desactivado limpio (`.saveButtonClean`) cuando no hay cambios.
    - **Skeleton Mirroring 1:1:**
      - `PerfilSeguridadSkeleton` en `Skeleton.tsx` replica exactamente las 3 filas de la tarjeta de Dispositivos y cuenta.

18. **Rediseño Unificado de Tab Notificaciones (Fase G9, 30/10/2026 - 31/10/2026):**
    - **Aclaración Canónica y Concisa de Canales (Web vs WhatsApp):**
      - Banner superior `.noticeCard`: Redacción ultra breve ("Alertas en la app y WhatsApp. Avisos y alertas en la app web. Resumen mensual al corte de ciclo por WhatsApp"). Padding compacto (10px 14px en móvil), sin redundancias ni menciones obvias (ej. "(icono de campana)").
    - **Eliminación Universal de Botones "Web" Redundantes y Filas Estáticas:**
      - Se removieron todas las píldoras repetitivas `[Web]`, subtítulos "Canales de entrega" y filas estáticas no configurables (ej. alertas de seguridad fijas). Cada fila cuenta únicamente con su switch iOS-style on/off y su componente `Stepper` numérico compacto si requiere parametrización.
    - **Textos Directos y No Paternalistas:**
      - Subtítulos y etiquetas breves de 1 renglón ("Aviso previo al cierre y vencimiento para evitar intereses", "Avisos al alcanzar el tope de una categoría", etc.), sin condescendencia ni explicaciones burocráticas largas.
    - **Arquitectura de Grilla 2 Columnas Desktop (`min-width: 1024px`) y 1 en Mobile:**
      - *Columna 1 (Pagos y compromisos):* Recordatorios de lo que vence (switch + Stepper de anticipación), Límites de presupuesto (switch + Stepper de umbral), y Suscripciones y servicios (switch + Stepper de anticipación).
      - *Columna 2 (Monitoreo y hábitos):* Metas cumplidas (switch), Recordatorio por inactividad (switch + Stepper de días), Gastos inusuales (switch), y Resumen semanal en app (switch).
      - *Sección Inferior (`.bottomSection`):* Reporte mensual por WhatsApp al día de corte (switch) y Horario de entrega (selector con `TimeInput`).
    - **Optimización de Espacio en Pantallas Chicas (Móviles / iPhone SE 375x667):**
      - `.subPanel` inline horizontal (`justify-content: space-between; align-items: center;`): el label queda a la izquierda ("Anticipación", "Umbral", "Inactividad") y el stepper a la derecha en una sola línea de 32px de alto, eliminando el apilado vertical forzado a 100% que inflaba cada tarjeta a 140px+.
      - Filas `.settingRow` compactas (padding 10px 14px, gap 8px), permitiendo ver múltiples opciones en pantalla sin que la barra inferior de navegación las tape.
    - **Barra Unificada de Guardado con Detección de Cambios (Dirty State):**
      - Barra de acción `.unifiedActionBar` con punto ámbar (`.dirtyDotAmber`) y texto "Cambios pendientes" ante cualquier cambio de switch, stepper o selector horario; o "Preferencias al día" con botón desactivado limpio (`.saveButtonClean`).
      - Persistencia vía `sileo.success` y feedback de loading con `LunarLoader`.
    - **Skeleton Mirroring Dedicado:**
      - Componente `PerfilNotificacionesSkeleton` en `Skeleton.tsx` que reproduce la estructura de 2 columnas superiores, 1 tarjeta inferior de WhatsApp (2 filas) y la barra de guardado durante la carga inicial.

21. **Norma Canónica de Dropdowns y Selectores Unificados (`SelectInput`):** Todo dropdown o menú desplegable de selección en módulos de la app (`src/pages/app/**`) debe utilizar exclusivamente `SelectInput` (`import { SelectInput, type SelectOption } from '@/components/ui'`). Prohibido terminantemente el uso de `<select>` nativo de HTML en módulos de la app. Soporta variante estándar y compacta (`size="sm"`) para barras de filtros y comparativas. En Desktop (`>= 768px`) se renderiza como panel flotante portalizado (`createPortal` en `document.body`) con posicionamiento inteligente y scroll vertical acotado; en Mobile (`<= 767px`) se transforma automáticamente en bottom sheet táctil modal (`Modal variant="sheet"` con touch targets >= 44px). Custodiado por la regla de auditoría **R34** con bloqueo terminante en git push. Ver detalle en `DISENO_UNIFICADO.md` §18.

22. **Nomenclatura Canónica de Monedas ("Pesos" y "Dólares", Prohibición de "ARS" y "USD" en UI):** En ningún texto, etiqueta, menú desplegable, botón, badge o mensaje visible para el usuario deben mostrarse los códigos "ARS" ni "USD". La interfaz debe presentar exclusivamente "Pesos" (en vez de "ARS") y "Dólares" (en vez de "USD"), transformando nombres de billeteras con `formatMoneda(moneda)` y montos con `formatMonto(monto, moneda)`. Los modelos internos de datos, enums y payloads del backend conservan intactos los códigos técnicos estándar `'ARS'` y `'USD'`. Custodiado por la regla de auditoría **R36** con límite 0 y cancelación automática en git push. Ver detalle en `DISENO_UNIFICADO.md` §19.

23. **Análisis (fase_n3_analisis_visual, 13/11/2026):** una sola columna con scroll normal; pestañas con la cápsula oficial; filtros arriba de lo que filtran (botón Filtros con hoja en celular); cada control una sola vez y solo donde actúa; tarjetas con alto según su contenido y sin scroll interno; porcentajes con formatPorcentaje y ejes con formatMontoCorto.

24. **Norma Canónica de Botones de Cierre y Descarte (`border-radius: 50%`):** Todo botón de cerrar panel lateral, modal, drawer, sheet o descarte con ícono `X` (clases `*closeBtn*`, `*closeButton*`, `*sideMenuCloseBtn*`, `*sheetCloseBtn*`, `*modalCloseBtn*`, etc.) debe tener obligatoriamente forma perfectamente circular (`border-radius: 50%` o `9999px`), diámetro estándar (típicamente 32x32px), fondo `var(--surface-alt)`, hover en `var(--border)` y focus ring visible. Prohibido terminantemente el uso de recuadros cuadrados o bordes semi-rectangulares (ej. `border-radius: 8px`). Custodiado por la regla de auditoría **R37** en `scripts/audit-design-rules.mjs` con bloqueo inviolable en git push. Ver detalle en `DISENO_UNIFICADO.md` §20.

25. **Norma Canónica de Botones de Colapso (`CollapseToggle`):** Todo botón o disparador para colapsar, plegar o expandir tarjetas, secciones o bloques en cabeceras debe utilizar obligatoriamente `CollapseToggle` (`import { CollapseToggle } from '@/components/ui'`). Prohibido terminantemente armar botones de colapso ad-hoc con bordes/cajas duras o clases duplicadas (`toggleCollapseBtn`, `cicloHeaderActions`, etc.). El diseño canónico hereda la apariencia limpia de `cicloHeaderActions`: fondo transparente, badge pill circular (`comerciosBadge`, `height: 20px`, `border-radius: 9999px`, fondo primario traslúcido) con texto dinámico ("Ocultar" / "Modificar"), chevron que rota 180° (`chevronIcon` / `chevronExpanded`), y en mobile (`<= 639px`) oculta la píldora dejando solo el chevron táctil. Admite `as="div"` si la cabecera completa ya es interactiva. Custodiado por la regla de auditoría **R38** en `scripts/audit-design-rules.mjs` con bloqueo en git push. Ver detalle en `DISENO_UNIFICADO.md` §21.

27. **Pantallas de referencia y contenido variable (fase_fs1e_correccion_margen_confirmar):**
    - Anchos de referencia de celulares (CSS px): 360 (Galaxy S24, J7 y la mayoría de Android de entrada), 375 (iPhone SE), 393 (iPhone 16/17), 412 (S24 Ultra, Pixel), 440 (iPhone Pro Max). Puntos de corte oficiales (FS2B, sintaxis clásica sin rangos ni solapes en 768/1024): celular `< 768px` (`@media (max-width: 767.98px)`), tablet `768px - 1023,98px` (`(min-width: 768px) and (max-width: 1023.98px)`), escritorio `>= 1024px` (`(min-width: 1024px)`); escala `1440/1920/2560` solo en `tokens.css`; `src/styles/puntosDeCorte.test.ts` en cero legado (`LEGADO = {}`, `TOPE_LEGADO = 0`) y `src/styles/responsiveAreas.test.ts` (`AREAS` + `SIN_PANTALLA`, test `COBERTURA`) cubriendo el 100% de `.css` y `.tsx` no test de `src/` (cualquier carpeta nueva se suma a `AREAS`; excepciones de terceros: `GoogleLoginButton` y `Sileo`).
    - En JS el ancho se lee solo con `useViewport` (`src/hooks/useViewport.ts`): prohibido `window.innerWidth` para decidir rango o `matchMedia` de ancho fuera del hook.
    - Defaults de diseño: piso de fuente `11px`, zona táctil mínima `44px` con `::before` invisible (sin agrandar el botón visible; cápsula `sm` sigue en `28px`), grillas a 1 columna en celular, tablas con `overflow-x: auto` en su contenedor y `white-space: nowrap` sin ellipsis resuelto caso por caso.
    - Montos que no entran: usar `MontoFit` (`src/components/ui/MontoFit`, completo o `formatMontoCorto`, nunca `…` ni achicar letra); `PageSummaryBar`: todo ítem con monto lleva `valorCorto`; barras de Presupuestos y Metas: columna mínima 86px; asoma media barra si no entran todas; nombre hasta 2 renglones.
    - Área segura inferior: iPhone con barra de inicio = 34px; SE, Galaxy y navegadores = 0. Nada se diseña asumiendo un valor fijo.
    - Lo que depende del ancho de pantalla va en media queries (o container queries) apoyadas en estos puntos; lo que depende del largo del contenido (montos, nombres) se prueba con el peor caso real (por ejemplo `"$ 5.393.731,05"`) y, si no entra, el contenido sale del control, nunca se achica la letra ni se parte en dos renglones.
    - Los botones del pie de un modal no llevan montos en la etiqueta y llevan padding horizontal de 16px.
    - **Un solo margen debajo del último botón:** en mobile debajo del último botón debe haber UN solo margen, igual a `--modal-footer-pad-bottom`; el `.content` del `Modal` con padding normal ya aporta ese margen cuando es el último hijo, así que un pie propio adentro del contenido lleva padding inferior `0` en mobile, y un modal `noPadding` aporta el margen en su propio pie. Todo modal o bottom sheet nuevo se mide en 360, 375, 393, 412 y 440px con 0 y 34px de área segura antes de darlo por bueno.
    - **Pie pegajoso en modales:** Un pie `position: sticky` adentro de un contenedor con scroll se ancla descontando el padding del contenedor; en mobile su `bottom` y su `margin-bottom` valen `calc(-1 * var(--modal-footer-pad-bottom))` para quedar a un solo margen del borde.
    - **Piso de letra 11px:** todo texto legible tiene un mínimo de `11px` (única excepción documentada: letra de respaldo en íconos o avatares `<= 20px`).
    - **Zona táctil mínima 44px:** todo elemento interactivo alcanza al menos `44 × 44px` con `::before`/`::after` e `inset` negativo sin cambiar lo visible. Vale para todo botón de cerrar del front; lo controla U7 de uiResponsive.test.ts.
    - **`white-space: nowrap` protegido:** solo se permite con `text-overflow: ellipsis` + `title`, dentro de `MontoFit`, o con comentario `/* nowrap-ok: <motivo> */` en la línea.
- **Control por área y bloques `@media` únicos (`responsiveAreas.test.ts`):** Cubre el 100% de `.css` y `.tsx` no test en `AREAS` + `SIN_PANTALLA` (`COBERTURA`) y prohíbe repetir dos bloques `@media` con la misma condición normalizada en un mismo `.css` (`R8`).
- **Prefijos Tailwind oficiales (`puntosDeCorte.test.ts` `T-A7`):** `tailwind.config.js` solo declara `md: '768px'` y `lg: '1024px'`; prohibidos `xs:`, `sm:`, `xl:`, `2xl:` en todo `src/**/*.tsx`.
- **Foco accesible válido (`accesibilidad.test.ts` `AC.9`):** Prohibido usar `var(--focus-ring)` dentro de `outline` (usar `var(--primary)` en `outline` o `var(--focus-ring)` en `box-shadow`) y prohibido `:focus-visible:focus-visible`.
- **Orden de cascada `@media` (`cascadaMedia.test.ts`):** En cada archivo `.css` (y en sus partes, en el orden de `@import`) todo bloque `@media` va DESPUÉS de las reglas base de los mismos selectores, y ningún selector descendiente/modificador base posterior a `@media (max-width: 767.98px)` puede pisar propiedades móviles del selector base.
- **Montaje único en layouts responsive (FC1):** Un layout nunca dibuja dos veces el mismo contenido para celular y escritorio; se elige con `useViewport`.
- **Contenedor centrado y escala en monitores grandes (`tokens.css` / `AppLayout`):** `.content` centrado (`margin-inline: auto`) con `--content-max-w` (`1440px` / `1600px` en `>= 1920px` / `1760px` en `>= 2560px`), escala tipográfica `--text-xs`..`--text-xl` + `--page-title-size`, escala de interlineado `--leading-*` y escalado raíz `html` en `>= 1920px` (`16.75px`) y `>= 2560px` (`17.5px`).

### Admin (fase_j3b_panel_admin y fase_j3b2_panel_admin)
- Celular (`<= 767px`): solo Usuarios (lista y detalle); `PageSummaryBar`, pestañas, Diseño y resto de secciones solo desde `768px`.
- Estados de uso con punto de 8 px + texto (`estadoVisual`), movimientos del mes y `AvatarUsuario` único `<img>` del admin (`referrerPolicy="no-referrer"` + iniciales).
- `SegmentedControl` ya no corta etiquetas en desktop (`>= 768px` en una línea con columnas iguales vía `grid-auto-columns: 1fr`); filtros con container query (`@container`).
- Lista-detalle (`UsuariosPanel`) en 2 columnas (`>= 1024px`) con detalle sticky; WhatsApp e IA en grilla de alto propio (`align-items: start`) y Conversaciones con `ui/CollapseToggle`.
- `IdentidadModal` con botones `fullWidth` y foco en email al eliminar; `SkeletonAdmin` y helpers puros en `src/utils/admin.ts`.

Textos de la web (cartelitos y campanita): siguen REGLAS_TEXTOS_WEB.md. Un texto nuevo se
escribe primero en ese archivo. Lo controlan app/core/reglas_texto_web.py y
tests/test_reglas_texto_web*.py en backend, y reglasTextoWeb.ts y textosCartelitos.test.ts.

### Laboratorio de avisos (fase_j4b2)
- **Rutas (solo admin)**: `/diseno/notificacion`, `/diseño/notificacion`,
  `/admin/diseno/notificacion` y `/app/diseno/notificacion` (dentro de `AppWrapper`, junto a
  `DisenoPage`); marco aislado `/diseno/notificacion/marco` dentro de `ProtectedRoute` admin
  y fuera de `AppWrapper`.
- **Catálogo (`src/data/catalogo-avisos.json`)**: generado con `npm run catalogo:avisos`
  (`scripts/generar-catalogo-avisos.mjs`). Cada vez que se suma o cambia un aviso (`sileo`)
  en `src/` hay que correr `npm run catalogo:avisos` (controlado por
  `src/data/catalogoAvisos.test.ts`).
- **Exclusión única**: `pages/admin/diseno/notificaciones/MarcoAvisos.tsx` es el único archivo
  excluido del escáner `src/utils/textosCartelitos.test.ts` porque solo muestra copias de los
  avisos de otros archivos.

### Avisos en el celular (fase_j4c)
- La campanita en el saludo del Inicio (`src/pages/app/dashboard/MobileGreeting.tsx`) abre
  `NotificacionesDrawer` mediante `useAbrirPanelNotificaciones`
  (`src/context/PanelNotificacionesContext.ts`, provisto por `AppLayout`).
- El encabezado de celular oculto de `AppLayout` (`.mobileHeader` y sus estilos) ya no existe.

### Deudas (bloque 7.1, T7a)
- Pantalla /app/deudas (pages/app/deudas/DeudasPage.tsx) con tres partes por ?tab=: Debés (por defecto), te_deben y recordatorios. ?deuda={id} abre el detalle. En el menú va entre Suscripciones y Herramientas, para todos. /app/tarjetas (enlace de los avisos de resumen) lleva a Billeteras.
- Los números son del servidor (GET /deudas/resumen, /cerradas, /recordatorios y /{id}): el front no suma ni resta. Fuera del módulo, cualquier pantalla lee deudas solo con el hook useResumenDeudas (P5); importar components/deudas desde afuera o importar de más desde adentro lo frena eslint (no-restricted-imports).
- Archivos: textos y orden en deudaVista.ts, altas en formDeuda.ts, pagos en pagoDeuda.ts y edición en edicionDeuda.ts (funciones puras con su test); un modal abierto por vez en VentanasDeudas.tsx.
- Nunca se pide una tasa ni un dato técnico (P2): alcanza con monto y cuotas, la cuota se estima en vivo y se cambia después en Editar. Lo estimado siempre dice "estimado". Toda alta o pago puede ir sin cuenta ("Se anota sin cambiar ningún saldo").
- Lo atrasado va primero y en rojo, con cuándo venció, sin tono de reto (P3). Las tarjetas y las compras en cuotas aparecen aparte con su enlace y no suman.
- Las cerradas quedan plegadas abajo: desde su detalle se borra un pago o un perdón mal anotado y la deuda vuelve a abrirse.
- El menú de arriba (.desktopHeader) usa minmax(max-content, 1fr) a la derecha: con más íconos se corre, no se encima.

### Deudas en el resto de la app (bloque 7.1, T7b)
- Inicio: DeudasInicio (Debés y Te deben de la moneda elegida, con useResumenDeudas; sin deudas no aparece), PreguntaDescubierto entre los avisos (una por vez) y los pagos tipo deuda de Próximos pagos, que abren /app/deudas?deuda={id} (enlaceDeuda). Textos y orden en src/utils/deudasTexto.ts.
- Detalle de la cuenta: SaldoNegativo muestra el texto del servidor (GET /deudas/descubierto/{id}) y las acciones de descubierto.ts. Nunca se pide el límite ni la tasa, solo Sí, No o No sé.
- Análisis: LineaDeudas va al pie del desglose de categorías (también en los informes), con signo y fuera de los totales. En la proyección, las cuotas de préstamos ya están dentro de las cuotas y se dicen aparte (deudasAnalisis.ts).
- ¿Me lo puedo permitir?: linea_peso_cuotas, después de las cuentas.
- "¿Qué es esta plata?" suma "Me devolvió plata que me debía" (QuienDevolvioCampo; POST /deudas/cobros). El selector usa layout="wrap": con cuatro opciones largas, en columnas se encimaban.
- Repartir: el interruptor "Repartir con otros" (ExtrasEgreso) guarda primero el gasto y después abre RepartirGastoModal (modal repartirGasto del registro). Cuánto es cada parte lo dice el servidor (vista previa). Reintegro o repartir, uno de los dos. Con tarjeta o en cuotas no se ofrece.
- Una transacción que es parte de una deuda abre DeudaDeTransaccionModal (Ver la deuda; "No era de una deuda" si era un cobro) y no el formulario.
- TransaccionModal arranca con estadoInicial (pasosTransaccion.ts): si el primer render fuera vacío, la elección automática pondría la cuenta principal y al guardar una edición el movimiento cambiaría de cuenta.
- Reintegro en resumen pagado: al editar una compra con reintegro recibido cuyo resumen ya se pagó, ReintegroResumen (src/utils/reintegroResumen.ts, GET /transacciones/{id}/reintegro/resumen) deja elegir "El ya pagado" o "El siguiente" y solo manda resumen en el PUT si cambió la elección; con "Todavía no" nunca se envía.
- Reintegro de una compra con tarjeta: ReintegroDestino pregunta "¿A dónde volvió la plata?" ("Al resumen" o "A una cuenta"); arranca en lo guardado o en lo último usado con esa tarjeta (GET /tarjetas/{id}/ultimo-reintegro). "¿En qué resumen va?" sale solo con "Al resumen".
- Pagar el resumen en dólares: PagarResumenModal pregunta con qué se pagó (arranca en lo último usado con esa tarjeta, paga_dolares_con). Con pesos, PagoConPesos pide un solo total y el día; vacío queda estimado por el servidor. Con dólares no se aclara nada.
- Compra en dólares pagada con pesos: en la lista y en Inicio va el monto en pesos y los dólares en la etiqueta (`etiquetaCompraTarjeta`, `monto_dolares` del servidor); su detalle dice lo que salió en pesos y si es estimado (`textoPagadoEnPesos`).
- Débito automático de la tarjeta: DebitoAutomaticoTarjeta, en el resumen de la tarjeta, debajo de las fechas. Apagado por defecto. Al prenderlo con resúmenes vencidos sin pagar los muestra y pregunta si el banco ya los cobró (VencidosSinPagar), sin nada elegido; sin respuesta quedan como deuda. Mientras quede algo de eso sin pagar (vencido_a_mano del resumen), debajo dice "Lo que ya venció lo pagás vos."
- Resumen de la tarjeta (TarjetaSummary): cada número sale de la moneda que se muestra (totalesResumen.ts), nunca de los totales sueltos del servidor, que son de la moneda de la tarjeta. "Resumen Pagado" solo si no queda nada en pesos ni en dólares.
- Reintegro de una compra en dólares con tarjeta a una cuenta en pesos: se piden los pesos que llegaron en lugar de los dólares. El texto del reintegro sale siempre de textoReintegro.

### Plan para salir, ¿te falta plata? y atrasos (bloque 7.1, T8a)
- En Debés, debajo de las deudas, AyudasDeudas abre las dos ventanas (VentanasDeudas: plan y falta_plata). Sin deudas solo aparece "¿Te falta plata?".
- PlanSalidaModal: primero lo atrasado, después el monto de más (propone el del servidor) y el orden, con "La más cara primero" o "La más chica primero" (si dan igual, no se elige). FaltaPlataModal: monto y cuándo se devuelve; las opciones vienen ordenadas del servidor.
- Fechas, ahorros, costos y textos son del servidor (P5): salidaVista.ts solo los escribe. useConsulta pide de nuevo cuando se deja de escribir y mantiene lo anterior mientras tanto.
- DeudaDetalleModal muestra atraso (qué significa y qué hacer) y valor_hoy tal como vienen del servidor.
- Los tipos de "Lo que se repite" pasaron a src/types/patrones.ts (index.ts había pasado las 1.300 líneas); se siguen importando desde @/types.
- **Tarjetas, cuotas y dólares** (turno 3, 28/12/2026): al editar una compra en cuotas, el monto y el presupuesto se mandan solo si cambiaron (`cambiosGrupoCuotas.ts`). En un gasto en dólares pagado en pesos, si cambian los dólares los pesos se calculan de nuevo (`pesosDelDebito`) con el cambio que ya tenía ese movimiento; si cambia el día, con el dólar de ese día, y los que escribió la persona no se tocan. En un gasto nuevo también vale el dólar del día elegido. El texto dice de dónde salen (`textosDelCambio`) y marca lo estimado. En el detalle de un presupuesto lo devuelto suma, en verde y con "+" (`montoDeDetalle.ts`).
- **Tarjetas como en las otras apps** (28/12/2026): borrar una compra con tarjeta pasa siempre por `useCompraPagada` (`preguntarSiEstabaPagada`): si ya estaba pagada abre `CompraPagadaModal` ("¿Cuánto pagaste en realidad?"); si no, sigue el confirm de siempre. Archivar y reactivar salen de `useArchivarTarjeta`, que avisa lo que queda por pagar. La billetera pide sus tarjetas con `con_deuda=true` y muestra las archivadas con deuda con el cartelito "Archivada"; a "Nueva transacción" van solo `tarjetasParaComprar`. Los textos y cuentas están en `compraPagada.ts` y `archivarTarjeta.ts`.
