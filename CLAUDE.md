# REGLAS OBLIGATORIAS DE FRONTEND — ARGENTUM

## Cómo responderle a Sebastián (regla n.º 1, 26/10/2026)
Sin explicaciones y sin vueltas. Solo: indicaciones, prompts, pushear o no, comandos completos y decisiones de negocio, siempre en pasos simples. Nada de causas técnicas, diagnósticos ni hallazgos.

Nota: `.agents/`, `.claude/` y `.codex/` no se versionan en Git. Este archivo es la fuente canónica.

0. **Celular, tablet y escritorio:** Antes de cualquier cambio que dependa del ancho de pantalla (pedidos "para mobile", "para tablet", "para escritorio" o que nombren un dispositivo) leer `RESPONSIVE.md`: define los únicos tres rangos (celular `max-width: 767.98px`, tablet `768px`–`1023.98px`, escritorio `min-width: 1024px`), qué se toca en cada pedido y qué está prohibido. Manda sobre cualquier otro documento.
1. **Constitución Visual:** Leer `DISENO_UNIFICADO.md` antes de tocar cualquier CSS o TSX de interfaz.
2. **Tokens Estrictos:** Usar únicamente variables de `tokens.css` y `elevation.css`. Prohibido introducir sombras, z-index, radios o espaciados literales sueltos.
3. **Selectores Canónicos:** Todo selector segmentado debe usar `ui/SegmentedControl` (la cápsula de la "Opción 1" de la página admin Diseño [sin pista, sin card, sin fondo detrás], con el botón elegido en `var(--primary)` y texto blanco; la "Opción 4" tiene pista o card y NO es la oficial; botones sueltos con gap 6px (`var(--selector-gap)`); botón inactivo transparente, sin borde, texto gris (`var(--text-2)`), 13px, peso 600; botón elegido con fondo `var(--primary)`, texto `#FFFFFF`, peso 700 y sombra suave `var(--elevation-pill)` con alcance 8px, igual que el punto activo del indicador de pasos; alto 40px, 44px en táctil y 56px apilado; admite `description?: string` para segunda línea de 11px en modo apilado; admite `badge?: number | string` para contadores; admite layout `'wrap'`; por decisión de Sebastián del 17/10). No crear `.segmentedBar`, `.methodGrid`, etc. Excepción permanente: selector de moneda de `BalanceCard` conserva su diseño redondeado original (`.currencyToggle` con píldora blanca activa y track translúcido).
4. **Anatomía y Espaciado de Modales:** Respetar la estructura oficial de `DISENO_UNIFICADO.md`:
   - Sistema de espaciado v3 basado en Gestalt por relación (cosas relacionadas, juntas; cosas distintas, separadas):
     - 8px etiqueta, texto de ayuda o error a control (`--modal-label-gap`). El hint/ayuda vive DENTRO del campo `[data-modal-field]`.
     - 8px lista de opciones/toggles de una misma pregunta (`--modal-option-gap`).
     - 12px campo a campo en el mismo bloque (`--modal-field-gap`).
     - 15.61px–20px fluido bloque a bloque (`--modal-block-gap`: 16px en 360px, 20px desde 768px).
     - 10px subtítulo de bloque a primer elemento (`--modal-section-title-gap`).
     - 20px header a primer bloque (`--modal-header-gap`).
     - 24px último bloque a botonera de footer (`--modal-footer-gap`).
     - 12px separación entre botones de footer (`--modal-footer-btn-gap`).
     - 20px lateral (`--modal-pad-x`).
   - Mecanismo único centralizado por atributos de marcado en `Modal.module.css`:
     - `[data-modal-frame]`: contenedores estructurales (slide, `modalContainer`, `formContainer`, `slidesContainer`, `mobileDrawerContainer`) con flex columna y `gap: 0`.
     - `[data-modal-stack]`: SOLO el contenedor del CUERPO del modal con gap `--modal-block-gap`. Prohibido en contenedores estructurales o que contengan directamente header o footer (R26 = 0).
     - `[data-modal-block]`: columna flex con gap `--modal-field-gap` (bloques de campos de una misma pregunta; requerido en modales con formulario, R22 = 0).
     - `[data-modal-field]`: columna flex con gap `--modal-label-gap` (control + etiqueta/ayuda/error).
     - `[data-modal-options]`: lista de opciones de una misma pregunta con gap `--modal-option-gap`.
     - `[data-modal-section-title]`: subtítulo de bloque con margen inferior `--modal-section-title-gap`.
     - `[data-modal-delete]`: botón o contenedor de eliminar entidad al final del último bloque de contenido (nunca en header ni footer).
     - Prohibición absoluta de estilos inline con `margin` o `padding` vertical dentro de modales (R27 = 0).
     - `[data-modal-carousel]` y `[data-modal-carousel-track]`: carrusel canónico único de tarjetas/billeteras. Scroller con sangrado full-bleed (`margin-inline: calc(-1 * var(--modal-pad-x))`, `padding-inline: var(--modal-pad-x)`), alojamiento vertical de sombras (`padding-top: var(--carousel-reach-top)`, `padding-bottom: var(--carousel-reach-bottom)`) y compensación con margen negativo patrón (4). Prohibido clases duplicadas de carrusel o overrides `:global(.wc*)` en modales (R23 = 0).
   - Componente `Modal` canónico con soporte `variant?: 'dialog' | 'sheet'` (sheet anclado abajo, handle superior, radio 20px 20px 0 0, `safe-area-inset-bottom`, overlay en `var(--z-modal)`).
   - Apilamiento robusto: contador de scroll lock a nivel módulo y pila de escape (`modalEscapeStack`) para cerrar solo el modal superior sin cerrar los inferiores.
   - Indicador de pasos unificado: prop `stepDots={{ total, current }}` en `<Modal>`, definición única en `Modal.module.css` (R13 = 1).
   - Pie de modal unificado con `ModalFooter` (Cancelar flex 1, Confirmar flex 2, gap 12px con `--modal-footer-btn-gap`, sin border-top divisor). Ningún pie de modal usa padding inferior literal; siempre `--modal-footer-pad-bottom` (`max(24px, calc(env(safe-area-inset-bottom, 0px) + 16px))` en móvil `<=767px` y `var(--space-xl)` en `>=768px`).
   - Capa de overlay en `z-index: var(--z-modal)`. Altura adaptativa por CSS natural con tope `var(--modal-max-h: 90dvh)` y scroll interno.
   - **Foco y teclado (fase_g2_modal_sin_autofocus):** al abrir un modal, un paso o una pantalla, el campo principal se enfoca solo en compu con autoFocus={esPunteroFino()} (src/utils/foco.ts); en celular el teclado nunca se abre solo. Cuando la persona toca para escribir (buscador, lupa, lápiz de editar nombre) el foco va siempre. Lo controla npm run audit:autofocus sobre todo src.
   - Criterio de scroll legítimo y form body único: En modales de formulario el scroll reside exclusivamente en el `Modal` base (`.content`). Prohibido doble scroll en `.formBody` o pasos; `overflow-y: auto` propio solo es legítimo en pickers o listas acotadas por diseño (bancos, búsqueda, notificaciones, cuentas en filtros).
5. **Componentes Canónicos de Dominio:**
   - **Card de Billetera Unificada (`BilleteraCard`):** Soporta `variant="full"` (geometría de página y pila inalterada) y `variant="select"` para carruseles/selectores (proporción ID-1 1.65:1, ancho fluido con container queries `min(clamp(..., 72cqi, ...), calc(100cqi - 48px))`, piso tipográfico de 11px en `.selectTipo` y `.selectMonedaBadge`, saldo grande sin truncar, logo 28px + nombre + estrella/inversión + slot contextual). `RealCardPreview` con misma proporción y cromo.
   - **Ícono de Movimiento Unificado (`MovimientoAvatar` y `resolverVisualMovimiento`):** Único componente y función pura para filas de transacciones/movimientos/cuotas. Orden: S1 Suscripciones (logo de marca o subcategoría), S2 Metas (Target unificado), S3 Subcategoría específica, S4 Categoría padre/default, S5 IA pendiente, S6 Transferencia. Caché compartida de suscripciones cargada en primer montaje (`getCachedSuscripciones`) e invalidada reactivamente vía `setCachedSuscripciones`. Prohibido renderizar íconos sueltos en bucles `.map` fuera de `MovimientoAvatar` (R24 = 0).
   - **Íconos de Movimiento (`MovimientoIconos`) y Reintegros (03/11/2026):** Los micro-íconos SVG junto al monto se alinean verticalmente al centro (`align-items: center`) con separación limpia (`gap: 6px` en `.amount`, `gap: 6px` entre íconos). Un reintegro se muestra invariablemente con signo positivo (`+`) y color verde de ingreso (`var(--success)` / `.amountIngreso` / `.amountPos`), nunca como gasto negativo en rojo. El egreso de compra original que generó el reintegro se muestra siempre como egreso con signo negativo (`-`) y color rojo (`var(--error)` / `.amountEgreso` / `.amountNeg`), conservando su ícono `%` si aplica.
   - **Inputs de Dinero (`MontoInput`):** Todo input de monto de dinero debe usar obligatoriamente `ui/MontoInput`. Otros inputs numéricos (cuotas, porcentajes, plazos) conservan inputs estándar.
6. **Sombras y Contención Estricta (R04, R05, R21, R41 y `audit:elevation`):**
   - Toda sombra proviene exclusivamente de tokens canónicos `var(--elevation-*)` / `var(--focus-ring)` y todo filtro de sombra de `var(--drop-shadow-*)` según `ELEVATION_SYSTEM.md` (R04 = 0, `npm run audit:elevation` = 0). Prohibidos literales en `box-shadow`, `text-shadow` distinto de `none`, `filter: drop-shadow(...)` literal, clases Tailwind de sombra no tokenizadas y `box-shadow` con `!important` (R05 = 0).
   - Ningún contenedor que recorta (`overflow: hidden/auto/scroll/clip` o `contain: paint|strict|content`) corta sombras, focos ni levantamientos (`transform`/`scale`) de sus hijos sin padding o margen de respiro (R21 = 0, incluyendo cruce de clases planas CSS Modules vía AST TSX; R41 = 0).
7. **Prohibiciones Absolutas:**
   - Prohibido `z-index` fuera de escala: los literales enteros 0 a 99 son válidos exclusivamente para orden local dentro de un componente; de 100 en adelante o valores negativos requieren obligatoriamente tokens `var(--z-*)` (R01 = 0 salvo Drawer muerto con 100).
   - Prohibido `border-radius: 24px` en modales/hojas (R02 = 0; usar `20px` o `var(--modal-radius)`).
   - Prohibidos márgenes negativos salvo los cuatro patrones documentados (1: solapamiento de pila, 2: sangrado full-bleed, 3: colapso óptico 1-2px, 4: compensación de padding de sombra de selección en carrusel) que cuenten obligatoriamente con comentario `/* r03-ok: <motivo de al menos 15 caracteres> */` en la línea anterior (R03 = 0).
   - Prohibido borrado de archivos por terminal o scripts salvo autorización explícita de Sebastián en el prompt del paso, cumpliendo las 4 pruebas de orfandad (sin imports estáticos/dinámicos, sin referencias en configs/json, sin menciones en código y tsc idéntico antes/después).
   - Prohibidos rebotes en curvas easing (`cubic-bezier` con y > 1, R06 = 0; usar `cubic-bezier(0.16, 1, 0.3, 1)`).
   - Prohibido `border-top` en selectores footer (R07 = 0).
   - Prohibido `overflow-x: hidden !important` (R09 = 0).
   - Prohibido ancho rígido `width/max-width >= 300px !important` (R17 = 0).
   - Prohibido uso de `vh` en alturas (usar `dvh`, R19 = 0 en código vivo).
   - Prohibido modales con formularios que omitan `[data-modal-block]` (R22 = 0).
   - Prohibido selectores propios de carrusel/card de billetera fuera de Modal base y BilleteraCard/RealCardPreview (R23 = 0).
   - Prohibido renderers de movimientos con SubcategoriaIcon/CategoriaIcon directamente en loops `.map` fuera de MovimientoAvatar (R24 = 0).
   - Prohibido tocar `BalanceCard.tsx` y `BalanceCard.module.css` (salvo la estrella unificada de cuenta principal en tamaño 12 y strokeWidth 2.4; el dashboard no muestra línea de metas debajo del balance por decisión de Sebastián del 03/11).
8. **Controles Base, Dominio, Foco y Movimiento (Fases fv3n a fv3p — Cierre):**
   - **Controles Unificados:** Todos los controles (`Input`, `Field`, `SelectInput`, `DateInput`, `TimeInput`, `PhoneCountrySelect`, `ColorPicker`, `Button`, y `MontoInput` outlined) derivan de tokens `--control-h` (44px, sm 36px), `--control-radius` (12px), `--control-pad-x` (14px), `--control-font` (15px, 16px en `<= 768px` para evitar auto-zoom iOS), y `--control-disabled-opacity` (0.5). `MontoInput` hero y compact preservan tamaño protagónico (36px, radio 16px y 12px) pero heredan opacidad deshabilitada y anillo de foco en contenedor.
   - **Foco Accesible por Selector Base (R28):** Cero `outline: none|0` sin `:focus`, `:focus-visible` o `:focus-within` con indicador visible (`var(--focus-ring)` o borde visible) en el mismo selector base (R28 = 0).
   - **Movimiento y Accesibilidad (R29, R30):** Cero `transition: all` en todo el alcance universal (R29 = 0). Tokens `--motion-fast` (150ms), `--motion-base` (220ms), `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)`. Todo movimiento cubierto por selector base bajo `@media (prefers-reduced-motion: reduce)` (R30 = 0).
   - **Hover Táctil (R31):** Efectos hover con `transform`/`scale` confinados a `@media (hover: hover) and (pointer: fine)` en todo el alcance (R31 = 0).
   - **Prevención de Zoom en iOS (R32):** Inputs, select y textarea reales con tamaño de fuente resuelto `>= 16px` en `<= 768px` (R32 = 0).
   - **Separación de Botones en Footer de Modal (R33):** Toda fila de botones del pie de modal debe usar obligatoriamente `gap: var(--modal-footer-btn-gap)` (12px) (R33 = 0).
   - **Alcance Universal y Excepciones:** Aplica al 100% de `src/`, incluyendo administración (`src/pages/admin/**` y `src/pages/AdminPage.module.css`). Excepciones permanentes intocables: `ui/SegmentedControl.*` y `BalanceCard.*`.
   - **Regla data-modal-field en Filas:** Controles en fila flex usan `.clase, .clase[data-modal-field] { display: flex; flex-direction: row; }` (especificidad 0,2,0) para no colapsar a columna flex.
   - **Contención de `!important` (R10):** Prohibido agregar `!important` fuera de casos indispensables de navegador/accesibilidad (anti-zoom iOS 16px, `prefers-reduced-motion`, overrides de terceros); todo conflicto propio se resuelve con orden de cascada o especificidad.
9. **Selectores de Elección Unificados (Fase fv3r):**
   - **Cápsula Oficial Universal:** TODO selector de elección propio del producto (tabs, pills, toggles) usa la cápsula oficial `ui/SegmentedControl`, incluidas las pantallas Perfil, Herramientas, Admin y Diseño.
   - **Excepciones Permanentes:** `ui/SegmentedControl.*` y `BalanceCard.*` (su `.currencyToggle` no se migra).
   - **Selectores No Cápsula por Naturaleza (no se migran):** Tambor giratorio de días del mes (`CicloFinancieroSelector` Apple Wheel Picker), muestras de color (`ColorPicker`), grilla de categorías (`CategoriaSelector` `.catGrid`), listas de filtros complejos (`FilterBar`), tarjetas de elección con contenido rico (`ui/SelectableSurface`, `PresupuestoModal` `.renewalOptions`, `CalculoCuotasResumen` `.planGrid`), y muestrarios comparativos de diseño (`InteractiveDemos`).
   - **Tokens de Controles de Admin:** Controles reales de formulario de admin (`searchInput`, `filterSelect`, etc.) usan altura 44px, radio 12px, padding-x 14px, fuente 15px (16px en <= 768px para R32 = 0).
10. **Verificación Previa y Candado:**
   - Correr `npm run lint` (que ejecuta `eslint`, `audit:rules` y `audit:elevation`), `node scripts/audit-design-rules.mjs` y `npm run audit:elevation` antes de cualquier commit/push.
   - La línea base solo se actualiza con `node scripts/audit-design-rules.mjs --update-baseline` y nunca debe sufrir aumentos.
   - En cada push corre el candado automático (`audit:rules` + `audit:elevation` + `audit:modales`); está prohibido usar `--no-verify`.
11. **Plan vigente (13/11/2026):** Plan único en el Project de Claude.ai: `claude/PLAN_VIGENTE_12-11.md` (versión 4). El front no hace cuentas de plata: las pide al backend con useSimulacionBackend. Lo que queda son ayudas de escritura (src/utils/ayudasEscritura.ts) y dibujo, registradas en scripts/formulas-plata-base.json; npm run audit:plata falla si aparece una cuenta nueva. Pruebas de front con Vitest (npm test). La cuota, el total financiado y el recargo de una compra en cuotas los calcula el backend (GET /grupos-cuotas/simular con useSimularCuotas); el front no los calcula. Textos sin tecnicismos: nada de jerga técnica ni financiera en lo que ve el usuario; en Análisis lo controla src/pages/app/analisis/sinTecnicismos.test.ts. La carpeta de auditorías es `D:\Argentum\auditorias` (variable `ARGENTUM_AUDITORIAS_DIR`); nunca `..\auditorias`.

12. **Patrón Obligatorio de Skeleton Mirroring y Reglas Responsive (Fase G3, 29/10/2026):**
    - **Skeleton Mirroring Estricto:** Toda pantalla, widget o módulo que consuma datos asíncronos (`isLoading` / `isPending`) debe proyectar un skeleton estructurado que replique exactamente el layout, dimensiones, bordes (`border-radius`), espaciados (`gap`, `padding`) y aspect-ratio del componente final. Prohibido el uso de pantallas en blanco, spinners aislados sin layout o contenedores vacíos que provoquen salto visual (CLS = 0).
    - **Fluidez y Anchos Relativos (320px a 1920px+):**
      - Prohibido el uso de anchos rígidos en píxeles (`width: Xpx` con X > 300px o sin contenedor responsive). Todo esqueleto debe emplear contenedores fluidos (`width: 100%`, `flex: 1`, `minmax(0, 1fr)`).
      - Bloques y líneas de texto deben utilizar anchos porcentuales deliberados (`40%`, `50%`, `60%`, `70%`, `80%`, `100%`) con alturas consistentes (`rem` o tokens de diseño).
      - Elementos cuadrangulares, tarjetas o avatares deben usar `aspect-ratio` o tokens de tamaño relativo.
    - **Centralización en Design System:** Todos los templates de skeleton deben residir y exportarse desde `src/components/ui/Skeleton/Skeleton.tsx` con estilos en `Skeleton.module.css` usando exclusivamente tokens oficiales (`--surface`, `--surface-alt`, `--border`). Prohibido definir clases ad-hoc `.skeleton` sueltas en CSS modules de páginas.
    - **Accesibilidad y Movimiento:** Todo skeleton debe incluir `role="status"`, `aria-label` descriptivo, texto oculto `.srOnly` para lectores de pantalla, y `animation: none` bajo `@media (prefers-reduced-motion: reduce)`.
    - **Referencia Canónica:** Ver la doctrina integral de contención, catálogo de errores comunes y checklist en la Regla 16.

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

16. **Doctrina Universal de Skeletons y Contención Estricta ("Los divs deben estar dentro de sus divs") (Fase G7, 30/10/2026):**
    - **Principio Fundamental de Contención Estricta:**
      - *Regla de Oro:* "Los divs deben estar dentro de sus divs". Jamás un elemento hijo (sea esqueleto de carga, tarjeta, contenedor de lista, gráfico o control interactivo) puede sobresalir, desbordar o perforar el perímetro delimitado por su elemento padre.
      - *Guardrail Box-Sizing:* Todo skeleton, contenedor, tarjeta, fila, grilla o bloque de carga DEBE definir obligatoriamente `box-sizing: border-box;` y `max-width: 100%;`. Ningún esqueleto o caja puede desbordar por sumatoria de padding, border o margin (`width: 100%` con padding lateral sin `box-sizing: border-box` queda estrictamente prohibido).
      - *Boundary de Recorte y Shrinkage:* Tarjetas (`.card`), envoltorios (`.cardContent`, `.chartCardContent`) y contenedores de grilla deben contar con `overflow: hidden;` (o `overflow: clip;`), `min-height: 0;` y `min-width: 0;` para habilitar el algoritmo de encogimiento flex/grid de la especificación CSS. Sin `min-height: 0`, un hijo flex/grid toma `min-height: auto` y desborda forzosamente al padre.
      - *Contención de Pistas en CSS Grid:* En grillas con alturas definidas o contenidas (ej. `.topRowCompact` o grillas de dashboard con `max-height: 260px`), es MANDATORIO declarar `grid-template-rows: minmax(0, 1fr)`. Si se omite o queda en `auto`, cualquier item hijo expande la pista de la grilla más allá de la altura de la grilla, solapándose y tapando físicamente las filas subsiguientes (`bottomRow`).
      - *Equilibrio en Grillas Desktop (`align-items: stretch`):* En filas de 2 o más columnas en escritorio donde se busca armonía visual simétrica, las tarjetas deben acompañar `align-items: stretch` con `height: 100%; display: flex; flex-direction: column; justify-content: space-between;`, evitando que una tarjeta corta flote o deje huecos mientras la adyacente se estira.

    - **Catálogo de Errores Comunes Encontrados (y Solución Canónica):**
      1. *Error 1: "Cajas dentro de cajas" (Cards inside cards) en skeletons:*
         - *Síntoma:* El skeleton desborda verticalmente por más de 100px y se sale de su tarjeta padre.
         - *Causa:* Aplicar bordes (`border: 1px solid var(--border)`), fondos de superficie (`background: var(--surface)`) o padding de tarjeta a items de lista internos (por ej. barras de categorías en gráficos, filas de próximos pagos o avatares de movimientos) que ya residen dentro de una tarjeta `.card`. Esto infla la altura de cada fila de ~38px a 66px+.
         - *Solución:* Skeletons planos sin bordes ni cajas duplicadas. Los items internos deben replicar exactamente la estructura plana del componente real montado (`.barItem`, `.pagoItem`, `.listItem`) con avatares o íconos SVG de su tamaño exacto y barras de texto proporcionales, sin decoraciones de tarjeta añadidas.
      2. *Error 2: Desborde y solapamiento de filas por track expansion en CSS Grid:*
         - *Síntoma:* La fila superior de tarjetas se proyecta hacia abajo e invade el espacio de la fila inferior (`bottomRow`), montándose encima de los siguientes widgets.
         - *Causa:* En CSS Grid, `grid-template-rows: auto` (por defecto) ignora `max-height` en la grilla y calcula la altura por contenido. Si el skeleton excede la altura nominal, la fila completa crece y pisa el contenido siguiente.
         - *Solución:* Declarar `grid-template-rows: minmax(0, 1fr)` en el contenedor `.topRowCompact` o grilla padre, y `overflow: hidden; max-height: 100%; min-height: 0;` en los contenedores hijos.
      3. *Error 3: Desnivel visual entre columnas adyacentes en Desktop:*
         - *Síntoma:* Dos tarjetas de configuración o información colocadas una al lado de la otra tienen alturas dispares, viéndose desbalanceadas.
         - *Causa:* Una tarjeta tiene 2 filas y la otra tiene 3 o textos más largos, y no se declara contención con `height: 100%` y `align-items: stretch`.
         - *Solución:* Configurar `align-items: stretch` en la grilla desktop (`min-width: 1024px`) y `height: 100%` con distribución flexible (`justify-content: space-between`) en los hijos para anclar botones y pies de tarjeta al fondo simétrico.
      4. *Error 4: "Double Wrapper Bug" (Márgenes y envolturas redundantes duplicadas):*
         - *Síntoma:* En móvil, el skeleton se ve desplazado o con márgenes laterales excesivos que achican el contenido a un hilo ilegible.
         - *Causa:* El skeleton añade un div contenedor externo que duplica el padding/margin que ya aplica la página o el layout principal (ej. `.presupuestosWrapper` anidado dos veces).
         - *Solución:* El skeleton debe insertarse directamente en el mismo punto del DOM donde se monta el componente definitivo, sin añadir envolturas decorativas ni márgenes exteriores propios.
      5. *Error 5: Anchos rígidos en píxeles que quiebran pantallas móviles:*
         - *Síntoma:* Scroll horizontal no deseado, textos que se cortan de a una letra por renglón vertical, o desborde en iPhone SE (320px/375px).
         - *Causa:* Declarar anchos en px fijos (`width: 320px`, `width: 200px`) en esqueletos de texto o badges sin contenedor elástico.
         - *Solución:* Usar siempre porcentajes deliberados (`width: 40%`, `60%`, `80%`, `100%`), `min-width: 0`, y clases flex con `flex-wrap: wrap` y `word-break: normal; overflow-wrap: break-word; hyphens: none;`.

    - **Reglas Responsivas Multi-Pantalla (320px a 1920px+):**
      - *Mobile Estricto (320px - 767,98px, ej. iPhone SE 375x667):*
        - Grillas se colapsan a 1 sola columna (`grid-template-columns: 1fr`).
        - En filas con botones o controles interactivos, usar envoltura flexible (`display: flex; flex-wrap: wrap; gap: var(--space-sm)`). El grupo de texto toma `flex: 1 1 180px` y los botones fluyen debajo fluidamente sin estrangular las etiquetas.
        - Altura táctil mínima de 44px en controles interactivos (R32: fuentes de input >= 16px para evitar auto-zoom iOS).
        - Cero scroll horizontal permitido (`max-width: 100%`).
      - *Tablet (768px - 1023,98px):*
        - Transición fluida a 1 o 2 columnas según la densidad.
        - Separaciones intermedias (`gap: var(--space-md)`).
      - *Desktop (1024px - 1920px+):*
        - Grillas de 2 o 3 columnas (`repeat(N, minmax(0, 1fr))`).
        - Columnas simétricas estiradas (`align-items: stretch`).
        - Máxima densidad informativa sin espacios vacíos desproporcionados ni cajas infladas artificialmente.

    - **Checklist y Protocolo Obligatorio para Todo Módulo Futuro:**
      1. ¿El skeleton reproduce fielmente el DOM del componente montado (Mirroring 1:1)?
      2. ¿Se eliminaron fondos (`--surface`) y bordes (`--border`) de items internos planos?
      3. ¿Todos los elementos respetan `box-sizing: border-box`, `max-width: 100%` y `min-height: 0`?
      4. ¿Las grillas definen `grid-template-rows: minmax(0, 1fr)` para evitar solapamiento de filas?
      5. ¿Se probó la vista en 320px (iPhone SE) asegurando ausencia total de scroll horizontal y de quiebres letra a letra?
      6. ¿El componente reside y se exporta desde `src/components/ui/Skeleton/Skeleton.tsx` con estilos en `Skeleton.module.css` usando tokens semánticos?
      7. ¿Se incluyó la prueba unitaria correspondiente en `src/utils/skeletonsResponsive.test.ts`?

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
      - *Columna 1 (Pagos y compromisos):* Vencimiento de tarjetas y cuotas (switch + Stepper de anticipación), Límites de presupuesto (switch + Stepper de umbral), y Suscripciones y servicios (switch + Stepper de anticipación).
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

19. **Barras del Sistema Móvil, Safe Areas, Clearance Blur iOS y PWA (Nov–Dic 2026):** fuente única de verdad en `src/utils/systemTheme.ts` (`SYSTEM_BAR_COLORS`: `'app'`, `'loading'`, `'atmospheric'`, `'surface'`, `'authHero'`) con pila LIFO `registerSystemBarSurface()` y pruebas automáticas de regresión en `src/utils/systemTheme.test.ts` (ver guía completa, tabla de módulos verificados y plantillas en `DISENO_UNIFICADO.md` §16). Para despejar la transición blur superior de iOS 26 / Dynamic Island (`~36px` bajo safe area), rige `--mobile-top-clearance: 48px` (`tokens.css`): `AppLayout.module.css` es propietario único de `env(safe-area-inset-top)` en `/app/*` (prohibido duplicarlo o agregar `padding-top > 0` móvil en páginas hijas, salvo el sangrado simétrico en `SuscripcionesPage`), standalone/auth/onboarding/floating/overlays/toasts usan `var(--mobile-top-clearance, 48px) + env(safe-area-inset-top)`, `Modal.module.css` limita `max-height` móvil debajo del despeje y cabeceras opacas sticky `top: 0` (`TermsPage`) no llevan `backdrop-filter`. Prohibido usar `black-translucent`, animar `background`/`background-color` en raíces, cabeceras sticky `top: 0` o bloques full-bleed (deben neutralizar `*` de `src/index.css` explicitando `transition` sin fondo + cobertura R30 `prefers-reduced-motion`), resetear `background-color` en radial-gradients, o montar `registerSystemBarSurface`/`<AtmosphericBackground>` dentro de ramas ocultas con `display: none` en móvil. Todo módulo nuevo debe respetar los safe areas y clearances, sumarse a `systemTheme.test.ts` si toca bordes y pasar `npm test`, `npm run lint` y `npm run build`.

20. **Norma Canónica de Márgenes, Contenedores y Ritmo Vertical de Módulos (Desktop y Mobile):** Propietario único del espaciado perimetral exterior es `AppLayout.module.css` (`--container-px-mobile: 20px`, `--container-px-tablet: 32px`, `--container-px-desktop: 48px`, `.content` centrado con `margin-inline: auto` y `max-width: var(--content-max-w)` de `1440px` / `1600px` en `>= 1920px` / `1760px` en `>= 2560px`, `padding-bottom: calc(110px + env(safe-area-inset-bottom, 0px))` en `.main` para despejar `MobileBottomNav`, y `padding-top: calc(var(--mobile-top-clearance, 48px) + env(safe-area-inset-top, 0px))` en móvil). Prohibido que las páginas o subcomponentes hijos bajo `src/pages/app/**` (incluyendo `Tab*.module.css`) agreguen padding lateral propio (`padding-inline` o `max-width < 100%` centrado), dupliquen `padding-bottom` con `safe-area-inset-bottom` en móvil, añadan `padding-top` en desktop o utilicen pseudoelementos `::after` con `height >= 16px` como espaciadores ficticios al pie. La separación vertical entre encabezado y contenido en las raíces de página (`.page`, `.root`, `.container`) se estandariza en `gap: var(--module-gap-mobile, 16px)` en móvil (`<= 767.98px`) y `gap: var(--module-gap-desktop, 24px)` en desktop (`>= 768px`). Custodiado por la regla de auditoría **R35** con bloqueo en git push. Ver detalle en `DISENO_UNIFICADO.md` §17.

21. **Norma Canónica de Dropdowns y Selectores Unificados (`SelectInput`):** Todo dropdown o menú desplegable de selección en módulos de la app (`src/pages/app/**`) debe utilizar exclusivamente `SelectInput` (`import { SelectInput, type SelectOption } from '@/components/ui'`). Prohibido terminantemente el uso de `<select>` nativo de HTML en módulos de la app. Soporta variante estándar y compacta (`size="sm"`) para barras de filtros y comparativas. En Desktop (`>= 768px`) se renderiza como panel flotante portalizado (`createPortal` en `document.body`) con posicionamiento inteligente y scroll vertical acotado; en Mobile (`<= 767px`) se transforma automáticamente en bottom sheet táctil modal (`Modal variant="sheet"` con touch targets >= 44px). Custodiado por la regla de auditoría **R34** con bloqueo terminante en git push. Ver detalle en `DISENO_UNIFICADO.md` §18.

22. **Nomenclatura Canónica de Monedas ("Pesos" y "Dólares", Prohibición de "ARS" y "USD" en UI):** En ningún texto, etiqueta, menú desplegable, botón, badge o mensaje visible para el usuario deben mostrarse los códigos "ARS" ni "USD". La interfaz debe presentar exclusivamente "Pesos" (en vez de "ARS") y "Dólares" (en vez de "USD"), transformando nombres de billeteras con `formatMoneda(moneda)` y montos con `formatMonto(monto, moneda)`. Los modelos internos de datos, enums y payloads del backend conservan intactos los códigos técnicos estándar `'ARS'` y `'USD'`. Custodiado por la regla de auditoría **R36** con límite 0 y cancelación automática en git push. Ver detalle en `DISENO_UNIFICADO.md` §19.

23. **Análisis (fase_n3_analisis_visual, 13/11/2026):** una sola columna con scroll normal; pestañas con la cápsula oficial; filtros arriba de lo que filtran (botón Filtros con hoja en celular); cada control una sola vez y solo donde actúa; tarjetas con alto según su contenido y sin scroll interno; porcentajes con formatPorcentaje y ejes con formatMontoCorto.

24. **Norma Canónica de Botones de Cierre y Descarte (`border-radius: 50%`):** Todo botón de cerrar panel lateral, modal, drawer, sheet o descarte con ícono `X` (clases `*closeBtn*`, `*closeButton*`, `*sideMenuCloseBtn*`, `*sheetCloseBtn*`, `*modalCloseBtn*`, etc.) debe tener obligatoriamente forma perfectamente circular (`border-radius: 50%` o `9999px`), diámetro estándar (típicamente 32x32px), fondo `var(--surface-alt)`, hover en `var(--border)` y focus ring visible. Prohibido terminantemente el uso de recuadros cuadrados o bordes semi-rectangulares (ej. `border-radius: 8px`). Custodiado por la regla de auditoría **R37** en `scripts/audit-design-rules.mjs` con bloqueo inviolable en git push. Ver detalle en `DISENO_UNIFICADO.md` §20.

25. **Norma Canónica de Botones de Colapso (`CollapseToggle`):** Todo botón o disparador para colapsar, plegar o expandir tarjetas, secciones o bloques en cabeceras debe utilizar obligatoriamente `CollapseToggle` (`import { CollapseToggle } from '@/components/ui'`). Prohibido terminantemente armar botones de colapso ad-hoc con bordes/cajas duras o clases duplicadas (`toggleCollapseBtn`, `cicloHeaderActions`, etc.). El diseño canónico hereda la apariencia limpia de `cicloHeaderActions`: fondo transparente, badge pill circular (`comerciosBadge`, `height: 20px`, `border-radius: 9999px`, fondo primario traslúcido) con texto dinámico ("Ocultar" / "Modificar"), chevron que rota 180° (`chevronIcon` / `chevronExpanded`), y en mobile (`<= 639px`) oculta la píldora dejando solo el chevron táctil. Admite `as="div"` si la cabecera completa ya es interactiva. Custodiado por la regla de auditoría **R38** en `scripts/audit-design-rules.mjs` con bloqueo en git push. Ver detalle en `DISENO_UNIFICADO.md` §21.

### Admin (fase_j3b_panel_admin y fase_j3b2_panel_admin)
- Celular (`<= 767px`): solo Usuarios (lista y detalle); `PageSummaryBar`, pestañas, Diseño y resto de secciones solo desde `768px`.
- Estados de uso con punto de 8 px + texto (`estadoVisual`), movimientos del mes y `AvatarUsuario` único `<img>` del admin (`referrerPolicy="no-referrer"` + iniciales).
- `SegmentedControl` ya no corta etiquetas en desktop (`>= 768px` en una línea con columnas iguales vía `grid-auto-columns: 1fr`); filtros con container query (`@container`).
- Lista-detalle (`UsuariosPanel`) en 2 columnas (`>= 1024px`) con detalle sticky; WhatsApp e IA en grilla de alto propio (`align-items: start`) y Conversaciones con `ui/CollapseToggle`.
- `IdentidadModal` con botones `fullWidth` y foco en email al eliminar; `SkeletonAdmin` y helpers puros en `src/utils/admin.ts`.

Textos de la web (cartelitos y campanita): siguen REGLAS_TEXTOS_WEB.md. Un texto nuevo se
escribe primero en ese archivo. Lo controlan app/core/reglas_texto_web.py y
tests/test_reglas_texto_web*.py en backend, y reglasTextoWeb.ts y textosCartelitos.test.ts.

26. **Tamaños y una línea de `SegmentedControl` (fase_fs1_selector_tamanos, 24/11/2026; ajuste celular fase_fs1b_correccion_celular):** En desktop (`>= 768px`), un grupo inline va en columnas iguales medidas por la etiqueta más larga en una sola línea (`grid-auto-flow: column; grid-auto-columns: 1fr`, `white-space: nowrap`, sin `flex: 1 1 0`); en celular (`<= 767px`), un grupo inline que no entra pasa a la fila siguiente (`display: flex; flex-wrap: wrap`, `flex: 1 1 auto`, `min-width: min(max-content, 100%)`), mientras `fullWidth` (`minmax(0, 1fr)`), `wrap` y `stacked` conservan su comportamiento. Prop `size?: 'sm' | 'md' | 'lg'` (default `'md'`, ajustado en `fase_fs1c_tamano_visual_toque`): `sm` 28px (`3px 10px`), `md` 32px (`4px 12px`), `lg` 36px (`5px 14px`), `stacked` 44px, radio 8px, letra 13px; la altura visual es igual en mouse y táctil y cada `.pill::before` extiende la zona de toque por fuera a `44px` (`--selector-touch`). Regla: el contenedor decide el tamaño (`sm` barra de tarjeta/filtro, `md` navegación de página, `lg` modal/drawer/formulario).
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
- **Contenedor centrado y escala en monitores grandes (`tokens.css` / `AppLayout`):** `.content` centrado (`margin-inline: auto`) con `--content-max-w` (`1440px` / `1600px` en `>= 1920px` / `1760px` en `>= 2560px`), escala tipográfica `--text-xs`..`--text-xl` + `--page-title-size` y escalado raíz `html` en `>= 1920px` (`106.25%`) y `>= 2560px` (`112.5%`).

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

### Altura de modales (fase_j4d)
OBLIGATORIO (desde fase_j4d, 30/11/2026): todo modal u hoja, nuevo o cambiado, mide lo que mide su
contenido con tope var(--modal-max-h); prohibidos los altos fijos, los mínimos que lo inflan, los
rellenos grandes abajo y las listas con barra propia dentro del cuerpo. Lo controla
src/components/ui/Modal/alturaModales.test.ts (npm run audit:modales), que corre antes de cada
push, en el CI y en el build de Cloudflare: si falla, no se puede pushear ni publicar. Nunca se
desactiva, nunca se saltea (git push --no-verify está prohibido) y una excepción nueva solo entra
en su lista EXCEPCIONES con motivo aprobado por Sebastián.

Control automático: src/components/ui/Modal/alturaModales.test.ts (fase_j4d). Las únicas medidas
fijas permitidas dentro de un modal están en su lista EXCEPCIONES; agregar una exige motivo.
La configuración de avisos vive únicamente en Perfil > Notificaciones (`TabNotificaciones`).

### Decisiones permanentes de UI y Dashboard (01/12/2026)
- **Sin recuadro de foco interno dentro de inputs embebidos en cards:** Cuando un `<input>` transparente vive dentro de un contenedor/card con bordes (como `MontoInput` / `.montoHeroField`, `.saldoInput`, `.porcentajeField`, `.cardDigitsInput`, `.cycleValueInput`, `.percepcionInputNumber`, `.fwNumInput`, `.wbCustomInput`, `.popoverSearchInput`, `.phoneInput`), el indicador visual de foco se aplica **exclusivamente al contenedor externo** que lo recubre (`:focus-within`). Queda **terminantemente prohibido** dibujar `outline` o `box-shadow` sobre el `<input>` interno en `:focus` o `:focus-visible` (siempre `outline: none; box-shadow: none;`). Custodiado por `AC.7` en `src/styles/accesibilidad.test.ts` y `DISENO_UNIFICADO.md` §25.
- **Sin badge de moneda redundante en `ActualizarSaldoModal`:** El header del modal `ActualizarSaldoModal` muestra únicamente el badge de nombre de la billetera (`.billeteraBadge`); no lleva `.monedaBadge` porque la moneda ya se muestra dentro de `MontoInput`.
- **Pregunta de saldo del dashboard excluye efectivo:** `AvisosConfianza` (front) y `pregunta_saldo_service.elegir_billetera_pregunta` (back) nunca preguntan ni muestran `"¿Cuánto tenés hoy en ...?"` para billeteras con `es_efectivo === true`, solo para el resto de billeteras operativas.
- **Difuminado edge-to-edge fijo en iOS (iOS 18 / iOS 26 Liquid Glass) y Android (05/12/2026):** Como Safari iOS 26 ignora `theme-color` y muestrea primero elementos `position: fixed` en `top: 0` / `bottom: 0` (y luego `<body>`), toda pantalla móvil edge-to-edge debe fijar sellos/viñetas `position: fixed` (`pointer-events: none; transition: none;`, cubriendo `[data-theme="dark"]` y `.dark`) en ambos bordes con franja sólida en el safe area (`max(2px, env(safe-area-inset-top|bottom, 0px))`) y degradado suave hacia el contenido. En pantallas bicolor (ej. `AuthLayout` móvil: `--auth-hero-bg` arriba y `--surface` abajo), el sello inferior fijo debe usar el color de la hoja inferior (`var(--surface)`) para no teñir la barra inferior con el color del hero. Las viñetas (`z-index: 20–25`) se renderizan siempre **fuera** de capas de fondo (`z-index: 0`) para quedar por encima de las cards (`z-index: 10`) al scrollear y debajo de controles flotantes (`50`), modales (`500`) y toasts (`600`), con `padding-bottom` suficiente para despejar el pie. Custodiado por `src/utils/systemTheme.test.ts` y `DISENO_UNIFICADO.md` §16.7.

28. **Sistema Unificado de Botones y Controles (Tandas A–E, 12/12/2026):**
    - **Tríada canónica (`@/components/ui`):** `<Button>` (`variant: 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-ghost' | 'outline'`, `size: 'sm' | 'md' | 'lg'`, `shape: 'rounded' | 'pill'`, `leftIcon`, `rightIcon`, `loading`, `fullWidth`, sin bordes en `secondary`/`ghost`), `<ButtonLink>` (mismo diseño sobre React Router `<Link to>` o `<a href>`), y `<IconButton>` (100% circular `border-radius: 50%`, sin bordes, `aria-label` obligatorio, variantes `ghost | subtle | danger-ghost | close`, tamaños `sm: 28px | md: 32px | lg: 40px` con zona táctil `44×44px` vía `::before`).
    - **Formas y contenedores:** `shape="rounded"` (`12px`, `--control-radius`) en formularios, cards y pies de modal (`<ModalFooter>` en proporción `1 : 2` con `gap: 12px`, sin borde superior); `shape="pill"` (`9999px`) en cabeceras, acciones compactas, banners y CTAs de auth; `SegmentedControl` sobre riel sin borde con arrastre elástico tipo iOS.
    - **Candados automáticos anti-regresión:** **`R39`** (`audit:rules` = 0: `border-radius: 50%/9999px` en `IconButton`/icon-only y sin `border` en botones estándar fuera de `.outline` y controles especializados), **`R40`** (`audit:rules` = 0: todo `<button>` nativo en `src/**/*.tsx` declara `type="button" | "submit" | "reset"` explícito) y **`AC.10`** (`src/styles/accesibilidad.test.ts`: todo `<button>` nativo o `<IconButton>` sin texto visible directo declara `aria-label` o `aria-labelledby`). Ver detalle completo en `DISENO_UNIFICADO.md` §6.

29. **Contención Anti-Recortes, Scrollers, Popovers, Íconos SVG y Regla `R41` (Tandas 1–3, 12/12/2026):**
    - **Scrollers horizontales y carruseles:** `--carousel-reach-bottom` en `20px` (`tokens.css`); todo contenedor `overflow-x: auto|scroll` no-tabla y fuera de `[data-modal-carousel]` declara `padding-inline >= 6px` + `scroll-padding-inline` explícito (salvo `/* scroll-pad-ok: <motivo >= 15 chars> */`), y queda prohibido `overflow-x: auto|scroll|hidden` junto a `overflow-y: visible` (`R41.2`).
    - **Truncamiento sin recortes silenciosos (`R41.1`):** Prohibido combinar `display: flex|inline-flex` con `text-overflow: ellipsis` en el mismo bloque CSS; el truncamiento se coloca en el `<span>` hijo bloque/inline-block con `min-width: 0`. Cajas de input/calendario con `overflow: hidden` usan `min-height` (soporte `1920px`/`2560px`) y anchos rígidos pasan a `min(Npx, 100%)`.
    - **Popovers y desplegables (`R41.3`):** Prohibidos popovers/dropdowns/menús `position: absolute` dentro de ancestros del mismo módulo con `overflow` o `contain: paint|strict|content`. Componentes UI con `.panel`/`.popover` `position: fixed` (`SelectInput`, `DateInput`, `TimeInput`, `ColorPicker`, `PhoneCountrySelect`) usan `createPortal(..., document.body)`, `z-index: var(--z-popover-top)` y clamp X/Y; el bloqueo de scroll móvil reside exclusivamente en `<Modal>`.
    - **Íconos SVG y avatares (`R41.4`):** Todos los íconos de `src/components/ui/icons/animated/*.tsx` usan `overflow="visible"` / `overflow: 'visible'` y `flexShrink: 0` (`buildIconSvgStyle`), y `SubcategoriaIcon`, `CategoriaIcon`, `TransferenciaDualAvatar` y todas las ramas de `MovimientoAvatar` conservan `flex-shrink: 0`.
    - **Candados automáticos:** `R41 = 0` y `R21 = 0` (endurecido con `contain: paint|strict|content` y cruce AST TSX <-> CSS Modules) en `scripts/audit-design-rules.mjs`, más suite dedicada `src/styles/contencionRecortes.test.ts`. Ver detalle en `DISENO_UNIFICADO.md` §8, `ELEVATION_SYSTEM.md` §5 y `RESPONSIVE.md` §4/§7.

30. **Sistema de Tema Claro/Oscuro (*Midnight Slate*), Tokens Semánticos, View Transitions y Regla `R42` (Tandas 1–3, 12/12/2026):**
    - **Tokens únicos (`src/index.css` + `src/styles/tokens.css`):** Superficies escalonadas *Midnight Slate* en oscuro (`--page: #0B0F17`, `--surface: #131924`, `--surface-2: #192130`, `--surface-elevated: #1D2535`, `--surface-alt: #20293A`, `--surface-3: #263145`), canales `--*-rgb`, tokens `--on-dark-*` / `--on-light-*` y placas de contraste para logos externos (`--logo-plate-bg`, `--logo-plate-border`).
    - **Paridad dual obligatoria:** Todo override dark en CSS debe declarar simultáneamente `[data-theme="dark"]` y `.dark` en la misma regla (`:global([data-theme="dark"]) .x, :global(.dark) .x`). Prohibidos colores literales UI en CSS y clases Tailwind de color hardcodeadas en `.tsx` fuera de tokens semánticos (preservando `BalanceCard`, `WppChatMockup`, catálogos de dominio y escenas verificadas por `systemTheme.test.ts`).
    - **Transición radial GPU:** `ThemeProvider.tsx` alterna tema con `document.startViewTransition` + `flushSync` sin transición wildcard en `*`, respetando `prefers-reduced-motion: reduce`.
    - **Candados automáticos:** Contraste WCAG 2.2 AA (`AC.11` >= 4.5:1 texto / >= 3.0:1 controles y `AC.12` escala *Midnight Slate* + View Transitions en `src/styles/accesibilidad.test.ts`) y regla **`R42 = 0`** (`scripts/audit-design-rules.mjs` + `AC.13`). Ver detalle completo en `DISENO_UNIFICADO.md` §26.
