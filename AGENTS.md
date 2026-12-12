# REGLAS OBLIGATORIAS DE FRONTEND — ARGENTUM

Nota: `.agents/`, `.claude/` y `.codex/` no se versionan en Git. Este archivo es la fuente canónica.

0. **Celular, tablet y escritorio:** Antes de cualquier cambio que dependa del ancho de pantalla (pedidos "para mobile", "para tablet", "para escritorio" o que nombren un dispositivo) leer `RESPONSIVE.md`: define los únicos tres rangos (celular `max-width: 767.98px`, tablet `768px`–`1023.98px`, escritorio `min-width: 1024px`), qué se toca en cada pedido y qué está prohibido. Manda sobre cualquier otro documento. El contenedor principal `.content` de `AppLayout` va centrado (`margin-inline: auto`) con `--content-max-w` (`1440px` base, `1600px` desde `1920px`, `1760px` desde `2560px`) y escalado raíz `html` en `tokens.css`. Candados automáticos vigentes: `src/styles/puntosDeCorte.test.ts` (`TOPE_LEGADO = 0` y `T-A7`: prohibidos prefijos Tailwind `xs:`, `sm:`, `xl:`, `2xl:` en TSX y `tailwind.config.js`), `src/styles/responsiveAreas.test.ts` (cobertura del 100% de `.css` y `.tsx` no test en `AREAS` + `SIN_PANTALLA`, y `R8`: cero bloques `@media` duplicados por condición normalizada dentro del mismo `.css`), `src/styles/cascadaMedia.test.ts` (todo `@media` va DESPUÉS de las reglas base de los mismos selectores y ningún descendiente/modificador base posterior a `@media (max-width: 767.98px)` puede pisar propiedades móviles), `src/styles/accesibilidad.test.ts` (`AC.9`: prohibido usar `var(--focus-ring)` dentro de `outline` y `:focus-visible:focus-visible`), y `scripts/audit-design-rules.mjs` (`R15` sincronizado a la escala oficial y `R35` cubriendo todos los archivos bajo `src/pages/app/**` y espaciadores `::after`). Un layout nunca dibuja dos veces el mismo contenido para celular y escritorio; se elige con `useViewport`.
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
   - Pie de modal unificado con `ModalFooter` (Cancelar flex 1, Confirmar flex 2, gap 12px con `--modal-footer-btn-gap`, sin border-top divisor).
   - Capa de overlay en `z-index: var(--z-modal)`. Altura adaptativa por CSS natural con tope `var(--modal-max-h: 90dvh)` y scroll interno.
   - Criterio de scroll legítimo y form body único: En modales de formulario el scroll reside exclusivamente en el `Modal` base (`.content`). Prohibido doble scroll en `.formBody` o pasos; `overflow-y: auto` propio solo es legítimo en pickers o listas acotadas por diseño (bancos, búsqueda, notificaciones, cuentas en filtros).
5. **Componentes Canónicos de Dominio:**
   - **Card de Billetera Unificada (`BilleteraCard`):** Soporta `variant="full"` (geometría de página y pila inalterada) y `variant="select"` para carruseles/selectores (proporción ID-1 1.65:1, ancho fluido con container queries `min(clamp(..., 72cqi, ...), calc(100cqi - 48px))`, piso tipográfico de 11px en `.selectTipo` y `.selectMonedaBadge`, saldo grande sin truncar, logo 28px + nombre + estrella/inversión + slot contextual). `RealCardPreview` con misma proporción y cromo.
   - **Ícono de Movimiento Unificado (`MovimientoAvatar` y `resolverVisualMovimiento`):** Único componente y función pura para filas de transacciones/movimientos/cuotas. Orden: S1 Suscripciones (logo de marca o subcategoría), S2 Metas (Target unificado), S3 Subcategoría específica, S4 Categoría padre/default, S5 IA pendiente, S6 Transferencia. Caché compartida de suscripciones cargada en primer montaje (`getCachedSuscripciones`) e invalidada reactivamente vía `setCachedSuscripciones`. Prohibido renderizar íconos sueltos en bucles `.map` fuera de `MovimientoAvatar` (R24 = 0).
   - **Inputs de Dinero (`MontoInput`):** Todo input de monto de dinero debe usar obligatoriamente `ui/MontoInput`. Otros inputs numéricos (cuotas, porcentajes, plazos) conservan inputs estándar.
6. **Sombras y Contención Estricta (R04, R05, R21):**
   - Toda sombra proviene exclusivamente de un token `var(--elevation-*)` (R04 = 0). Prohibido `box-shadow` con `!important` (R05 = 0).
   - Ningún contenedor que recorta (`overflow: hidden/auto/scroll/clip`) corta sombras, focos ni levantamientos (`transform`/`scale`).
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
   - Prohibido tocar `BalanceCard.tsx` y `BalanceCard.module.css` (salvo la estrella unificada de cuenta principal en tamaño 12 y strokeWidth 2.4).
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
   - **Selectores No Cápsula por Naturaleza (no se migran):** Grilla de días del mes (`CicloFinancieroSelector` `.dayGrid`), muestras de color (`ColorPicker`), grilla de categorías (`CategoriaSelector` `.catGrid`), listas de filtros complejos (`FilterBar`), tarjetas de elección con contenido rico (`ui/SelectableSurface`, `PresupuestoModal` `.renewalOptions`, `CalculoCuotasResumen` `.planGrid`), y muestrarios comparativos de diseño (`InteractiveDemos`).
   - **Tokens de Controles de Admin:** Controles reales de formulario de admin (`searchInput`, `filterSelect`, etc.) usan altura 44px, radio 12px, padding-x 14px, fuente 15px (16px en <= 768px para R32 = 0).
10. **Verificación Previa y Candado:**
   - Correr `npm run lint` y `node scripts/audit-design-rules.mjs` antes de cualquier commit.
   - La línea base solo se actualiza con `node scripts/audit-design-rules.mjs --update-baseline` y nunca debe sufrir aumentos.
   - En cada push corre el candado automático; está prohibido usar `--no-verify`.
11. **Plan vigente (13/11/2026):** Plan único en el Project de Claude.ai: `claude/PLAN_VIGENTE_12-11.md` (versión 4). El front no hace cuentas de plata: las pide al backend con useSimulacionBackend. Lo que queda son ayudas de escritura (src/utils/ayudasEscritura.ts) y dibujo, registradas en scripts/formulas-plata-base.json; npm run audit:plata falla si aparece una cuenta nueva. Pruebas de front con Vitest (npm test). La cuota, el total financiado y el recargo de una compra en cuotas los calcula el backend (GET /grupos-cuotas/simular con useSimularCuotas); el front no los calcula. Textos sin tecnicismos: nada de jerga técnica ni financiera en lo que ve el usuario; en Análisis lo controla src/pages/app/analisis/sinTecnicismos.test.ts. La carpeta de auditorías es `D:\Argentum\auditorias` (variable `ARGENTUM_AUDITORIAS_DIR`); nunca `..\auditorias`.
12. **Operaciones de plata sin duplicados (24/10/2026):** los 7 envíos que mueven plata (crear transacción, transferencia, pagar resumen, aporte o retiro de meta, prepagar cuotas, registrar rendimiento y actualizar saldo) mandan una clave de operación con `nuevaClaveOperacion()` y `encabezadoClave(clave)` de `src/services/api.ts`. El componente guarda la clave en un `useRef`, la crea al abrir el modal y la renueva solo después de un envío exitoso (si el envío falla, el reintento usa la misma clave). Todo modal o pantalla nueva que mueva plata sigue el mismo patrón.
13. **Backend local en desarrollo (fase_v3_entorno_local):** en tu PC (`vite serve`), `vite.config.ts` prohíbe `VITE_API_URL` que no sea relativa o `localhost`/`127.0.0.1`, garantizando conexión exclusiva con el backend local.
14. **Categorías (fase_categorias):** íconos por nombre con respaldo onError (subcategoría al padre, categoría a la inicial), orden desde la API, "Otros" = subcategoría vacía.
15. **Excel de presupuestos (fase_excel_presupuestos):** DescargarExcelModal en PresupuestosPage para exportar el historial y utilidades en excelPresupuestos.ts (nombreArchivoExcel y leerDetalleError).
16. **Barras del Sistema Móvil, Safe Areas, Clearance Blur iOS y PWA (Nov 2026):** fuente única de verdad en `src/utils/systemTheme.ts` (`SYSTEM_BAR_COLORS`: `'app'`, `'loading'`, `'atmospheric'`, `'surface'`) con pila LIFO `registerSystemBarSurface()` y verificación obligatoria en `src/utils/systemTheme.test.ts` (ver guía y checklist completos en `DISENO_UNIFICADO.md` §16). Para despejar la transición blur superior de iOS 26 / Dynamic Island (`~36px` bajo safe area), usar el token `--mobile-top-clearance: 48px` (`tokens.css`): `AppLayout.module.css` es propietario único de `env(safe-area-inset-top)` dentro de `/app/*` (prohibido duplicarlo o añadir `padding-top > 0` móvil en páginas hijas, salvo el sangrado simétrico en `SuscripcionesPage`), pantallas standalone/auth/onboarding/overlays/toasts/sheets usan `var(--mobile-top-clearance, 48px) + env(safe-area-inset-top)`, `Modal.module.css` acota `max-height` móvil debajo del despeje y los headers opacos sticky `top: 0` (`TermsPage`) no usan `backdrop-filter`. Prohibido usar `black-translucent`, animar `background`/`background-color` en selectores raíz, sticky `top: 0` o full-bleed (deben anular `*` de `src/index.css` con `transition: color ...` + R30 `@media (prefers-reduced-motion: reduce)`), pisar `background-color` con shorthand `background: radial-gradient(...)`, o montar `registerSystemBarSurface`/`<AtmosphericBackground>` dentro de ramas ocultas con `display: none` en móvil. Todo módulo nuevo debe registrarse en `systemTheme.test.ts` y pasar `npm test`, `npm run lint` y `npm run build`.

Textos de la web (cartelitos y campanita): siguen REGLAS_TEXTOS_WEB.md. Un texto nuevo se
escribe primero en ese archivo. Lo controlan app/core/reglas_texto_web.py y
tests/test_reglas_texto_web*.py en backend, y reglasTextoWeb.ts y textosCartelitos.test.ts.

17. **Altura de modales (fase_j4d):**
OBLIGATORIO (desde fase_j4d, 30/11/2026): todo modal u hoja, nuevo o cambiado, mide lo que mide su
contenido con tope var(--modal-max-h); prohibidos los altos fijos, los mínimos que lo inflan, los
rellenos grandes abajo y las listas con barra propia dentro del cuerpo. Lo controla
src/components/ui/Modal/alturaModales.test.ts (npm run audit:modales), que corre antes de cada
push, en el CI y en el build de Cloudflare: si falla, no se puede pushear ni publicar. Nunca se
desactiva, nunca se saltea (git push --no-verify está prohibido) y una excepción nueva solo entra
en su lista EXCEPCIONES con motivo aprobado por Sebastián.
