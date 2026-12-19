# RESPONSIVE — CELULAR, TABLET Y ESCRITORIO EN ARGENTUM

Fuente única y obligatoria para cualquier cambio que dependa del ancho de pantalla. Todo agente (Antigravity, Claude, Codex) la lee ANTES de tocar estilos cuando el pedido menciona celular, mobile, tablet, escritorio, desktop, compu o un dispositivo. Si algo de otro documento la contradice, manda este archivo. Vigente desde el 26/11/2026 (fases FS2B a F2).

## 1. Los tres rangos (no hay otros)

| Nombre | Ancho | Qué abarca | CSS (copiar tal cual) | JS (solo con el hook) | Anchos donde se verifica |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Celular (mobile) | hasta 767,98px | Todos los celulares: chicos (320–359), medianos (360–399), grandes (400–479) y plegables o celulares acostados (480–767) | `@media (max-width: 767.98px)` | `useViewport().esCelular` | 320, 360, 375, 393, 412, 440, 480, 600 y 767 (y que 768 no cambie) |
| Tablet | 768 a 1023,98px | Tablets chicas y grandes en vertical, plegables abiertos | `@media (min-width: 768px) and (max-width: 1023.98px)` | `useViewport().esTablet` | 768, 820 y 1023 (y que 767 y 1024 no cambien) |
| Escritorio (desktop) | desde 1024px | Tablets acostadas, notebooks, monitores comunes y muy grandes | `@media (min-width: 1024px)` | `useViewport().esEscritorio` | 1024, 1280, 1440 y 1920 (y que 1023 no cambie) |

> Excepción única: el header de computadora (`AppLayout.module.css`) usa además el corte
> `1199,98 / 1200` para mostrar el nombre y el email del usuario solo desde 1200 px.
> Ningún otro archivo puede usarlo.

- Los modelos de celular (Galaxy, iPhone, Pixel) son solo ejemplos de que hay celulares chicos, medianos y grandes: nada se diseña para un modelo puntual. Todo tiene que verse bien en CUALQUIER ancho del rango, desde el más chico hasta el más grande; por eso se verifica en varios anchos repartidos y no en uno.
- "Tablet y escritorio juntos" (todo lo que no es celular): `@media (min-width: 768px)` / `!useViewport().esCelular`.
- Pantallas muy grandes: no se agregan cortes en componentes. El contenedor principal `.content` de `AppLayout` va centrado (`margin-inline: auto; max-width: var(--content-max-w)`), con `--content-max-w` igual a `1440px` base, `1600px` desde `1920px` y `1760px` desde `2560px`. La tipografía y medidas `rem` escalan proporcionalmente en `html` usando porcentaje (`104.6875%` desde `1920px`, `109.375%` desde `2560px`, respetando la preferencia de fuente del navegador) junto a `--screen-scale` (`1`, `1.1`, `1.2`), definidos únicamente en `src/styles/tokens.css` (sin pisada de `font-size` en `src/index.css`).
- Escala tipográfica canónica (`src/styles/tokens.css`): `--text-xs` (`0.75rem` / 12px), `--text-sm` (`0.8125rem` / 13px), `--text-base` (`0.9375rem` / 15px), `--text-md` (`1rem` / 16px), `--text-lg` (`1.125rem` / 18px), `--text-xl` (`1.25rem` / 20px) y `--page-title-size` (`clamp(1.375rem, 1.15rem + 0.6vw, 1.75rem)`).
- Escala oficial de interlineado (`src/styles/tokens.css`): `--leading-none` (`1`), `--leading-tight` (`1.15`), `--leading-snug` (`1.25`), `--leading-normal` (`1.45`) y `--leading-relaxed` (`1.6`). Todo `font-size >= 18px` (`1.125rem`) lleva `line-height` explícito (`--leading-tight` o `--leading-snug`), todo texto descriptivo/aviso/subtítulo mantiene `line-height >= 1.35` (`--leading-normal`/`--leading-relaxed`), y quedan prohibidos los `line-height` en `px` fijos para que el escalado en `1920px`/`2560px` y el zoom del usuario nunca superpongan renglones (`R43.2`).
- JS: el ancho se lee SOLO con `useViewport()` de `src/hooks/useViewport.ts` (`tipo`, `esCelular`, `esTablet`, `esEscritorio`). Prohibido `window.innerWidth <=/>=` y `matchMedia('(max-width: …)')` fuera del hook. Restar `window.innerWidth - ancho` para posicionar un popover sí está permitido.

## 2. Cómo interpretar un pedido de Sebastián

| Lo que dice | Qué se toca | Qué NO se toca |
| :--- | :--- | :--- |
| "en mobile", "en el celular", "en mi teléfono", "en el iPhone", "en el Samsung" | Solo el bloque `@media (max-width: 767.98px)` del archivo del componente (o la rama `esCelular` en JS). | Estilos base, tablet y escritorio. |
| "en tablet", "en el iPad" | Solo el bloque `@media (min-width: 768px) and (max-width: 1023.98px)` (o `esTablet`). | Celular y escritorio. |
| "en escritorio", "en desktop", "en la compu", "en la notebook", "en el monitor" | Solo `@media (min-width: 1024px)` (o `esEscritorio`). Si el cambio también tiene que valer en tablet, decilo en la respuesta y usá `@media (min-width: 768px)`. | Celular. |
| "en todos lados", "siempre", o no nombra pantalla y el cambio no depende del ancho | Los estilos base del componente. | — |
| Nombra un ancho o un modelo ("en 360 se corta", "en mi Samsung") | Se corrige en su rango (celular, tablet o escritorio) con un valor fluido que sirva para todo el rango, nunca con un corte nuevo para ese ancho o modelo. | Los otros rangos. |

Reglas para escribir el cambio:
1. Cada archivo .css tiene como máximo un bloque por rango (`767.98`, tablet, `1024`, y si hace falta `min-width: 768px`). Si ya existe, el cambio va adentro; si no existe, se crea uno solo, después de los estilos base del componente.
2. En cada archivo .css (y en sus partes, en el orden de @import) todo bloque `@media` va DESPUÉS de las reglas base de los mismos selectores; si se mueven o fusionan bloques `@media`, nunca subirlos arriba de la regla base. Lo controla `src/styles/cascadaMedia.test.ts`.
3. Un layout nunca dibuja dos veces el mismo contenido para celular y escritorio ocultando ramas con `display: none`; se elige condicionalmente con `useViewport()` (dobles montajes migrados al cierre del Bloque 1).
4. Prohibido agregar `!important` fuera de casos indispensables de navegador/accesibilidad (anti-zoom iOS 16px, `prefers-reduced-motion`, overrides de terceros; regla `R10 = 24`, blindada por archivo únicamente en `sileo.css`, `index.css`, `GoogleLoginButton.module.css` y `AnimacionPreviewPage.module.css`): si una regla no aplica, el orden de cascada o la especificidad están mal y se corrige eso.
5. Al terminar, se mide en los anchos de la tabla del rango tocado y en los bordes del rango vecino (767/768 o 1023/1024) para confirmar que el otro rango no cambió.

## 3. Qué es distinto en cada rango (cómo está hoy y cómo tiene que quedar todo lo nuevo)

| Tema | Celular (< 768) | Tablet (768–1023,98) | Escritorio (≥ 1024) |
| :--- | :--- | :--- | :--- |
| Navegación | Barra inferior (`MobileBottomNav`) + menú "Más" (`MobileMoreSheet`) + cabecera móvil | Cabecera superior compacta: sin título del logo ni nombre/email del usuario (perfil como botón circular) | Cabecera superior completa |
| Margen lateral del contenido | `--container-px-mobile` (20px) + área segura; arriba `--mobile-top-clearance` (48px) + área segura | 32px arriba, `--container-px-tablet` (32px) a los costados | 40px arriba, `--container-px-desktop` (48px); `.content` centrado (`margin-inline: auto`) con `--content-max-w` (`1440px` / `1600px` en `>= 1920px` / `1760px` en `>= 2560px`) |
| Modales | Hoja desde abajo (bottom sheet) a todo el ancho; pie con `--modal-footer-pad-bottom` = máx(24px, área segura + 16px) | Ventana centrada con el ancho de su tamaño (`--modal-w-sm/md/lg/xl`); pie 20px | Igual que tablet |
| Calendario y hora (DateInput / TimeInput) | Hoja desde abajo | Ventanita (popover) | Ventanita (popover) |
| Grillas de tarjetas y módulos | 1 columna (salvo grillas de íconos chicos, como categorías en 4 columnas) | Dashboard: 2 columnas; Billeteras: 2 columnas; Presupuestos y Metas: `auto-fill` con `minmax(min(300px, 100%), 1fr)`; Análisis: 2 columnas con filtros inline | Dashboard y Billeteras: 3 columnas; Presupuestos y Metas: grilla fluida `minmax(min(300px, 100%), 1fr)`; Análisis: grilla completa |
| Texto de botones | Puede pasar a 2 renglones (`white-space: normal; text-wrap: balance`) | 1 renglón si entra | 1 renglón si entra |
| Gráficos de barras de Presupuestos y Metas | Columnas de 86px como mínimo; si no entran todas asoma media barra; nombres hasta 2 renglones | Igual | Igual |
| Tablas | Con su contenedor en `overflow-x: auto` | Igual | Igual |

## 4. Reglas que valen en los tres rangos

- Letra mínima 11px en todo texto que se lee (en CSS, en Tailwind `text-[Npx]` y en `fontSize` en línea). Si no entra, se deja partir en 2 renglones (line-clamp + title) o se ajusta el espacio; nunca se achica la letra. Única excepción: la letra de respaldo dentro de un ícono o avatar de 20px o menos.
- Etiquetas en un renglón y frases que bajan (decisión 2A): de 320 a 1440 px,
  títulos, montos, fechas, botones, chips, etiquetas y nombres nunca quedan cortados,
  con "…" nuevo ni partidos en dos renglones o filas; las frases de lectura
  (oraciones con verbo: subtítulos, descripciones, ayudas, notas) sí pueden bajar.
- Zona de toque mínima 44 × 44px con un área invisible (`::before` o `::after` con `inset` negativo) sin cambiar lo que se ve. La cápsula (`SegmentedControl`) queda en 28px visibles con su área de toque ya resuelta.
- Aire táctil (`Thumb Room >= 8px`, `R43.4`): todo contenedor de controles interactivos consecutivos (`*Actions`, `*Chips*`, `*Presets*`, `*FilterGroup`, `*Stepper*`, `*ItemsList`, `*AccountsList`, `*PlanGrid`, `*MobileMenu`, `*CatList`, `*MovsList`, `*SheetActionsList`, `*HeaderActions`, `*TopNavTrack`) debe mantener `gap >= 8px` (`var(--space-sm)`) en celular, tablet y escritorio (salvo `SegmentedControl`, `BalanceCard` o comentario explícito `/* thumb-ok: <motivo >= 15 chars> */`).
- Montos: nunca cortados con "…". Si no entran, `MontoFit` muestra la forma corta (`formatMontoCorto`: "$ 1,2 M") con el monto completo en `title` y `aria-label`. En `PageSummaryBar`, todo ítem con monto lleva `valorCorto`.
- `white-space: nowrap` solo con ellipsis + title, con `MontoFit`, o con el comentario `/* nowrap-ok: <motivo> */` en la misma línea.
- Nada de `100vw` (incluye la barra de scroll y genera desborde horizontal): `100%`. Tampoco `vh` sin prefijo (`dvh`/`svh`/`lvh`). En `@media (max-width: 767.98px)`, `html, body` usa `overflow-x: clip` (nunca `overflow-x: hidden`, que rompe `position: sticky`). Todo `font-size: clamp(...)` lleva `rem` en el término preferido (WCAG 1.4.4, salvo la excepción permanente `BalanceCard.module.css`), y se prohíbe `flex-direction: *-reverse` sobre contenedores con botones interactivos (WCAG 2.4.3).
- Anchos fijos grandes con `min(Npx, 100%)`. En cajas de input/calendario con `overflow: hidden` sensibles al escalado de `1920px`/`2560px`, usar `min-height` en lugar de `height` rígido.
- Scrollers horizontales (`overflow-x: auto|scroll`) fuera de tablas y `[data-modal-carousel]`: declarar `padding-inline >= 6px` y `scroll-padding-inline` explícito (salvo `/* scroll-pad-ok: <motivo> */`) para que sombras, focos y zonas táctiles no se recorten en el primer y último ítem.
- Truncamiento seguro: nunca combinar `display: flex|inline-flex` con `text-overflow: ellipsis` en el mismo bloque; aplicar `ellipsis` sobre un hijo bloque/inline-block con `min-width: 0`.
- Popovers y desplegables: nunca dejar un popover `position: absolute` dentro de un ancestro con `overflow`; los paneles/popovers `position: fixed` de `components/ui` deben usar `createPortal` + `z-index: var(--z-popover-top)` y clamp X/Y al viewport.
- Íconos SVG animados y avatares (`ui/icons/animated`, `SubcategoriaIcon`, `MovimientoAvatar`): `overflow="visible"` / `overflow: 'visible'` y `flex-shrink: 0` obligatorios para evitar recortes de trazos y aplastamiento en `320px`/`375px`.
- Excepciones permanentes: el selector Pesos/Dólares de `BalanceCard`; la cápsula sin pista, card ni fondo detrás; el pie de los modales (`ModalFooter`); controles de terceros (`GoogleLoginButton` en iframe de Google con alto 40px en `toque-ok`, y `sileo` con `--sileo-width: 100%` acotado dentro de `@media (max-width: 767.98px)`).

## 5. Ajustes finos dentro del celular (chico vs grande) sin cortes nuevos

Si algo se ve bien en un celular grande pero apretado en uno chico, no se agrega `@media (max-width: 400px)` ni nada parecido. Se usa un valor fluido que vaya de A (en el celular más chico, 320px) a B (en 768px):

`clamp(A, calc(A + (B - A) * (100vw - 320px) / 448), B)`

Ejemplo: gap de 8px en 320 y 12px desde 768 → `gap: clamp(8px, calc(8px + 4 * (100vw - 320px) / 448), 12px);`. Los valores fluidos que ya existen (calculados desde 360) no se rehacen. Si el componente vive dentro de una caja que no ocupa todo el ancho, se usa una container query (`container-type: inline-size` y unidades `cqi`) en vez de `vw`. También sirven `min()`, `max()`, `flex-wrap`, `grid-template-columns: repeat(auto-fit, minmax(min(Npx, 100%), 1fr))` y los tokens tipográficos (`--text-xs`..`--text-xl`, `--page-title-size`).

## 6. Prohibido

- Cualquier corte de ancho distinto de los de la sección 1 (639, 640, 600, 480, 479, 420, 360, 920, 1100, etc.).
- Tailwind CSS (retirado por completo al cierre del Bloque 1): sin `tailwind.config.js`, sin `postcss.config.js`, sin `@import "tailwindcss/..."` y prohibidos los prefijos responsive (`xs:`, `sm:`, `md:`, `lg:`, `xl:`, `2xl:`) en TSX (`T-A7`).
- Bloques `@media` duplicados con la misma condición normalizada dentro del mismo archivo `.css` (respetando particiones `@import './*.parteN.css'`).
- Usar `var(--focus-ring)` dentro de `outline` (`--focus-ring` es un valor de `box-shadow`; en `outline` usar `var(--primary)`) o selectores duplicados `:focus-visible:focus-visible`.
- La sintaxis de rango (`width < 768px`, `768px <= width`): no funciona en celulares viejos.
- `max-width: 768px`, `max-width: 767px`, `max-width: 1024px` y `max-width: 1023px` (se solapan o dejan huecos en los bordes).
- `window.innerWidth` o `matchMedia` de ancho fuera de `useViewport`.
- Achicar la letra o el área de toque para que algo entre.
- Combinar `display: flex|inline-flex` con `text-overflow: ellipsis` (`R41.1`) o `overflow-x: auto|scroll|hidden` con `overflow-y: visible` (`R41.2`).
- Declarar `line-height` en `px` fijos, dejar títulos/cifras `>= 18px` sin `line-height` explícito, bajar de `1.35` el interlineado de descripciones/avisos (`R43.2`), usar literales `px` fuera de `{0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48}` (incluyendo decimales) en `gap`/`padding*`/`margin*` (`R08`/`R43.1`), o comprimir controles interactivos consecutivos con `gap < 8px` (`R43.4`).

## 7. Controles automáticos (si fallan, el cambio está mal; nunca se aflojan para que pasen)

- `src/styles/puntosDeCorte.test.ts`: cortes oficiales, sin rango ni solapes, legado en cero (`LEGADO = {}`, `TOPE_LEGADO = 0`), 0 `matchMedia` de ancho fuera de `useViewport.ts`, y verificación del retiro total de Tailwind CSS (`T-A7`: sin `tailwind.config.js`, sin `postcss.config.js`, sin imports ni prefijos responsive en TSX).
- `src/components/ui/uiResponsive.test.ts`: componentes compartidos (letra, nowrap, toque, botones de cerrar con área de 44px).
- `src/styles/responsiveAreas.test.ts`: reglas `R1`–`R8` (incluyendo `R8`: cero bloques `@media` duplicados por archivo `.css`) y cobertura total del 100% de `.css` y `.tsx` (no test) de `src/` mediante `AREAS` + lista cerrada `SIN_PANTALLA` (`COBERTURA`). Cualquier carpeta o pantalla nueva se agrega a `AREAS` (o a `SIN_PANTALLA` con motivo solo si no dibuja estilos ni marcado propio).
- `src/styles/cascadaMedia.test.ts`: sigue `@import "./styles/*.css"` en `src/index.css` y `.parteN.css`, garantizando que ninguna declaración dentro de `@media` quede pisada por una regla base posterior del mismo selector y propiedad ni por selectores descendientes/modificadores base posteriores a cualquier corte oficial (`767.98`, `768`, `1023.98`, `1024`, `1920`, `2560`).
- `src/styles/responsive2026.test.ts`: candados de cierre del Bloque 1 (`R26.1` `overflow-x: clip` en `html, body` móvil; `R26.2` cero `font-size: clamp(...)` sin `rem` en término preferido fuera de `BalanceCard.module.css`; `R26.3` cero `flex-direction: *-reverse` sobre contenedores con botones interactivos; `R26.4` cero `vh` sin prefijo ni `100vw` en `src/`).
- `src/styles/accesibilidad.test.ts`: `AC.1`–`AC.9`, incluyendo `AC.9` (prohibición de `outline` con `var(--focus-ring)` y `:focus-visible:focus-visible`).
- `src/styles/contencionRecortes.test.ts`: verifica `buildIconSvgStyle`, los 70 íconos animados (`overflow="visible"` + `flexShrink: 0`), `SubcategoriaIcon`, todas las ramas de `MovimientoAvatar`, y el cumplimiento de `R41 = 0` y `R21 = 0`.
- `src/styles/espaciadoTipografia.test.ts`: verifica `--space-5xl` + los 5 tokens `--leading-*` (`ET.1`), ausencia de cualquier variable CSS `var(--*)` no definida en `src/` (`ET.2`), los 4 candados del hook `pre-push` (`audit:rules`, `audit:elevation`, `audit:modales`, `audit:avisos`, `ET.3`) y el cumplimiento de `R43 = 0` y `R08 = 0` (`ET.4`).
- `npm run lint` (incluye `audit:rules`, con `R08` endurecido para decimales, `R10 = 24` blindado por archivo, `R15` sincronizado a la escala oficial, `R21` endurecido con `contain` + cruce AST TSX <-> CSS Modules, `R35` cubriendo todos los archivos bajo `src/pages/app/**` y espaciadores `::after`, `R41 = 0` anti-recortes, `R42 = 0` paridad/tokens de tema y `R43 = 0` espaciado/tipografía/Gestalt/Thumb Room).

## 8. Checklist antes de dar algo por terminado

1. ¿El cambio está solo en el rango pedido? ¿Los bordes del rango vecino (767/768, 1023/1024) quedaron iguales?
2. ¿Se midió en todos los anchos del rango (sección 1), desde el más chico hasta el más grande, y no solo en uno?
3. ¿Hay desborde horizontal (`scrollWidth > clientWidth` en `html`)? Tiene que ser 0.
4. ¿Hay letra < 11px, montos con "…", tocables < 44px o textos cortados sin title?
5. ¿Pasan `npx vitest run`, `npx tsc -b` y `npm run lint`?
