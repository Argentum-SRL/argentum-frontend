# Reglas del frontend: estilos, tokens y contención (detalle)

Copia textual de lo que decía CLAUDE.md hasta el 15/12/2026, ordenada por tema (paso fase_ahorro_c_front). Se lee solo cuando el paso toca este tema. Si algo de acá choca con CLAUDE.md, manda CLAUDE.md. Los números de espaciado, colores, radios y sombras salen de src/styles/tokens.css y elevation.css. Un plan con fecha nombrado acá es viejo: el plan vigente es claude/PLAN_VIGENTE.md del Project.

1. **Constitución Visual:** Leer `DISENO_UNIFICADO.md` antes de tocar cualquier CSS o TSX de interfaz.

2. **Tokens Estrictos:** Usar únicamente variables de `tokens.css` y `elevation.css`. Prohibido introducir sombras, z-index, radios o espaciados literales sueltos.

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

12. **Patrón Obligatorio de Skeleton Mirroring y Reglas Responsive (Fase G3, 29/10/2026):**
    - **Skeleton Mirroring Estricto:** Toda pantalla, widget o módulo que consuma datos asíncronos (`isLoading` / `isPending`) debe proyectar un skeleton estructurado que replique exactamente el layout, dimensiones, bordes (`border-radius`), espaciados (`gap`, `padding`) y aspect-ratio del componente final. Prohibido el uso de pantallas en blanco, spinners aislados sin layout o contenedores vacíos que provoquen salto visual (CLS = 0).
    - **Fluidez y Anchos Relativos (320px a 1920px+):**
      - Prohibido el uso de anchos rígidos en píxeles (`width: Xpx` con X > 300px o sin contenedor responsive). Todo esqueleto debe emplear contenedores fluidos (`width: 100%`, `flex: 1`, `minmax(0, 1fr)`).
      - Bloques y líneas de texto deben utilizar anchos porcentuales deliberados (`40%`, `50%`, `60%`, `70%`, `80%`, `100%`) con alturas consistentes (`rem` o tokens de diseño).
      - Elementos cuadrangulares, tarjetas o avatares deben usar `aspect-ratio` o tokens de tamaño relativo.
    - **Centralización en Design System:** Todos los templates de skeleton deben residir y exportarse desde `src/components/ui/Skeleton/Skeleton.tsx` con estilos en `Skeleton.module.css` usando exclusivamente tokens oficiales (`--surface`, `--surface-alt`, `--border`). Prohibido definir clases ad-hoc `.skeleton` sueltas en CSS modules de páginas.
    - **Accesibilidad y Movimiento:** Todo skeleton debe incluir `role="status"`, `aria-label` descriptivo, texto oculto `.srOnly` para lectores de pantalla, y `animation: none` bajo `@media (prefers-reduced-motion: reduce)`.
    - **Referencia Canónica:** Ver la doctrina integral de contención, catálogo de errores comunes y checklist en la Regla 16.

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

19. **Barras del Sistema Móvil, Safe Areas, Clearance Blur iOS y PWA (Nov–Dic 2026):** fuente única de verdad en `src/utils/systemTheme.ts` (`SYSTEM_BAR_COLORS`: `'app'`, `'loading'`, `'atmospheric'`, `'surface'`, `'authHero'`) con pila LIFO `registerSystemBarSurface()` y pruebas automáticas de regresión en `src/utils/systemTheme.test.ts` (ver guía completa, tabla de módulos verificados y plantillas en `DISENO_UNIFICADO.md` §16). Para despejar la transición blur superior de iOS 26 / Dynamic Island (`~36px` bajo safe area), rige `--mobile-top-clearance: 48px` (`tokens.css`): `AppLayout.module.css` es propietario único de `env(safe-area-inset-top)` en `/app/*` (prohibido duplicarlo o agregar `padding-top > 0` móvil en páginas hijas, salvo el sangrado simétrico en `SuscripcionesPage`), standalone/auth/onboarding/floating/overlays/toasts usan `var(--mobile-top-clearance, 48px) + env(safe-area-inset-top)`, `Modal.module.css` limita `max-height` móvil debajo del despeje y cabeceras opacas sticky `top: 0` (`TermsPage`) no llevan `backdrop-filter`. Prohibido usar `black-translucent`, animar `background`/`background-color` en raíces, cabeceras sticky `top: 0` o bloques full-bleed (deben neutralizar `*` de `src/index.css` explicitando `transition` sin fondo + cobertura R30 `prefers-reduced-motion`), resetear `background-color` en radial-gradients, o montar `registerSystemBarSurface`/`<AtmosphericBackground>` dentro de ramas ocultas con `display: none` en móvil. Todo módulo nuevo debe respetar los safe areas y clearances, sumarse a `systemTheme.test.ts` si toca bordes y pasar `npm test`, `npm run lint` y `npm run build`.

20. **Norma Canónica de Márgenes, Contenedores y Ritmo Vertical de Módulos (Desktop y Mobile):** Propietario único del espaciado perimetral exterior es `AppLayout.module.css` (`--container-px-mobile: 20px`, `--container-px-tablet: 32px`, `--container-px-desktop: 48px`, `.content` centrado con `margin-inline: auto` y `max-width: var(--content-max-w)` de `1440px` / `1600px` en `>= 1920px` / `1760px` en `>= 2560px`, `padding-bottom: calc(110px + env(safe-area-inset-bottom, 0px))` en `.main` para despejar `MobileBottomNav`, y `padding-top: calc(var(--mobile-top-clearance, 48px) + env(safe-area-inset-top, 0px))` en móvil). Prohibido que las páginas o subcomponentes hijos bajo `src/pages/app/**` (incluyendo `Tab*.module.css`) agreguen padding lateral propio (`padding-inline` o `max-width < 100%` centrado), dupliquen `padding-bottom` con `safe-area-inset-bottom` en móvil, añadan `padding-top` en desktop o utilicen pseudoelementos `::after` con `height >= 16px` como espaciadores ficticios al pie. La separación vertical entre encabezado y contenido en las raíces de página (`.page`, `.root`, `.container`) se estandariza en `gap: var(--module-gap-mobile, 16px)` en móvil (`<= 767.98px`) y `gap: var(--module-gap-desktop, 24px)` en desktop (`>= 768px`). Custodiado por la regla de auditoría **R35** con bloqueo en git push. Ver detalle en `DISENO_UNIFICADO.md` §17.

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

31. **Agrupación Gestalt, Escala Rítmica, Interlineado (`--leading-*`), Aire Táctil (`Thumb Room >= 8px`), Regla `R43 = 0` y Candado `audit:avisos` en `pre-push` (Tandas 1–4, 13/12/2026):**
    - **Tokens fundacionales (`src/styles/tokens.css`):** `--space-5xl: 48px`, `--container-px-mobile/tablet/desktop`, `--modal-block-gap` fluido (`18px–24px`), `--modal-section-title-gap: var(--space-sm)` (`8px`) y escala de interlineado `--leading-none: 1`, `--leading-tight: 1.15`, `--leading-snug: 1.25`, `--leading-normal: 1.45`, `--leading-relaxed: 1.6`. Cero variables fantasma (`--spacing-*`, `--radius-sm`, `--radius-md`, `--radius`).
    - **Endurecimiento de `R08 = 0` y nueva regla `R43 = 0` (`scripts/audit-design-rules.mjs`, línea base `0` en `scripts/design-rules-baseline.json`):**
      - `R08`: captura enteros y decimales (`(\d+(?:\.\d+)?)px`) en `gap`, `row-gap` y `column-gap`.
      - `R43.1`: exige escala `{0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48}` en `padding*` y `margin*` (fuera de fallbacks en `var(...)`, excluyendo `tokens.css`, `elevation.css`, `sileo.css`, `SegmentedControl.module.css`, `BalanceCard.module.css`, `WppChatMockup.module.css` y comentarios `/* space-ok: <motivo >= 15 chars> */`).
      - `R43.2`: prohíbe `line-height` en `px` fijos, exige `line-height` explícito en todo selector de texto con `font-size >= 18px` (`1.125rem`) y bloquea `line-height < 1.35` en selectores descriptivos/aviso (`*Desc`, `*Subtitle`, `*Notice`, `*Hint`, `*Disclaimer`, `*Explanation`, salvo títulos/labels).
      - `R43.3`: prohíbe mezclar `.formField` + `data-modal-block` en el mismo elemento JSX y prohíbe envolver simultáneamente dos secciones interactivas independientes (`<SegmentedControl` + `[data-modal-carousel]` o `>= 2` `[data-modal-carousel]`) dentro de un mismo `data-modal-block`.
      - `R43.4`: bloquea `gap`/`row-gap`/`column-gap < 8px` en contenedores de controles interactivos consecutivos (`*Actions`, `*Chips*`, `*Presets*`, `*FilterGroup`, `*Stepper*`, `*ItemsList`, `*AccountsList`, `*PlanGrid`, `*MobileMenu`, `*CatList`, `*MovsList`, `*SheetActionsList`, `*HeaderActions`, `*TopNavTrack`), excluyendo `SegmentedControl.module.css`, `BalanceCard.module.css`, `WppChatMockup.module.css` y comentarios `/* thumb-ok: <motivo >= 15 chars> */`.
    - **Suite unitaria y hook `pre-push`:** `src/styles/espaciadoTipografia.test.ts` (`ET.1`–`ET.4`) valida tokens, ausencia de variables fantasma, los 4 candados de `scripts/install-hooks.mjs` (`audit:rules`, `audit:elevation`, `audit:modales` y `audit:avisos`) y `R43 === 0` / `R08 === 0`. Ver detalle en `DISENO_UNIFICADO.md` §27 y `RESPONSIVE.md` §1/§4/§6/§7.
