# CONSTITUCIÓN DEL DISEÑO UNIFICADO — ARGENTUM

Documento normativo de arquitectura visual, tokens, componentes canónicos y reglas de interfaz para Argentum Frontend.  
Cualquier desarrollo, refactorización o auditoría de componentes debe adherir estrictamente a los estándares definidos en esta especificación.

---

## 1. Principios y Uso de este Documento

1. **Unicidad del Sistema:** Todo valor de espaciado, radio, color, sombra o apilamiento debe derivar exclusivamente de las variables CSS de tokens (`tokens.css` y `elevation.css`). Prohibido introducir píxeles literales o tokens ad-hoc.
2. **Jerarquía Funcional:** El diseño transmite estructura lógica sin depender de ornamentaciones innecesarias ni movimientos distractores.
3. **Contención Física:** Ningún elemento puede desbordar o recortar visualmente sus sombras o focos sobre sus contenedores vecinos.
4. **Protección Automática:** Cada regla está custodiada por controles automatizados (`npm run audit:rules`), impidiendo regresiones en el flujo de integración continua.

---

## 2. Escala de Espaciado

La escala de espaciado de Argentum está calibrada para ofrecer ritmo vertical armónico y predictibilidad en todas las densidades de pantalla.

| Token | Valor | Uso Normativo |
| :--- | :--- | :--- |
| `--space-2xs` | `2px` | Ajustes sub-pixel, bordes internos, microalineación. |
| `--space-xs` | `4px` | Padding interno de controles compactos. |
| `--space-icon` | `6px` | Separación exclusiva entre ícono y texto; separación interna de controles. |
| `--space-sm` | `8px` | Gap entre etiqueta y campo (`--modal-label-gap`), grupos de opciones (`--modal-option-gap`), subtítulo de bloque (`--modal-section-title-gap`). |
| `--space-md` | `12px` | Separación entre campos (`--modal-field-gap`), gap entre botones de footer (`--modal-footer-btn-gap`). |
| `--space-lg` | `16px` | Padding de tarjetas y ritmo vertical móvil (`--module-gap-mobile`). |
| `--space-xl` | `20px` | Header a contenido (`--modal-header-gap`), padding lateral (`--modal-pad-x`, `--container-px-mobile`). |
| `--space-2xl` | `24px` | Valor desktop de `--modal-block-gap` (fluido de 18px a 24px), último contenido a footer (`--modal-footer-gap`), ritmo desktop (`--module-gap-desktop`). |
| `--space-3xl` | `32px` | Separación entre módulos o secciones mayores y margen lateral tablet (`--container-px-tablet`). |
| `--space-4xl` | `40px` | Márgenes estructurales y descansos visuales amplios. |
| `--space-5xl` | `48px` | Separación máxima entre macrosecciones de layout y margen lateral desktop (`--container-px-desktop`). |

### 2.1 Escala Tipográfica Canónica y Contenedor Máximo (`tokens.css`)

| Token | Valor | Uso Normativo |
| :--- | :--- | :--- |
| `--text-xs` | `0.75rem` (12px) | Etiquetas secundarias, metadatos y badges legibles (piso global absoluto: 11px). |
| `--text-sm` | `0.8125rem` (13px) | Textos auxiliares, subtítulos secundarios, ayudas y controles compactos. |
| `--text-base` | `0.9375rem` (15px) | Texto estándar de interfaz, filas de listas, controles desktop y botones. |
| `--text-md` | `1rem` (16px) | Lectura principal, títulos de tarjeta y controles móviles (anti-zoom iOS). |
| `--text-lg` | `1.125rem` (18px) | Subtítulos de sección, títulos de tarjetas destacados y encabezados internos. |
| `--text-xl` | `1.25rem` (20px) | Encabezados secundarios mayores y cifras destacadas. |
| `--page-title-size` | `clamp(1.375rem, 1.15rem + 0.6vw, 1.75rem)` | Título principal de página (`h1`), fluido de 22px en celular a 28px en escritorio. |
| `--content-max-w` | `1440px` (`1600px` en `>= 1920px`, `1760px` en `>= 2560px`) | Ancho máximo centrado del contenedor `.content` de `AppLayout` (`margin-inline: auto`). |

En monitores amplios, `tokens.css` escala la raíz `html` en porcentaje (`104.6875%` desde `1920px` y `109.375%` desde `2560px`, respetando el tamaño de fuente del navegador) junto con `--screen-scale` (`1`, `1.1`, `1.2`), manteniendo proporciones legibles en pantallas Full HD, QHD y 4K sin crear cortes ad-hoc en componentes.

### 2.2 Escala Oficial de Interlineado (`--leading-*`, `tokens.css`)

| Token | Valor | Uso Normativo |
| :--- | :--- | :--- |
| `--leading-none` | `1` | Cifras de una línea, badges compactos, íconos/avatares y step dots. |
| `--leading-tight` | `1.15` | Títulos de página (`h1`), montos hero (`>= 20px`) y KPIs destacados. |
| `--leading-snug` | `1.25` | Títulos de modal, títulos de tarjetas (`h2`/`h3`) y etiquetas de controles. |
| `--leading-normal` | `1.45` | Cuerpo de texto, subtítulos, descripciones, alertas, ayudas y listas. |
| `--leading-relaxed` | `1.6` | Párrafos largos de lectura (`TermsPage`, estados vacíos, onboarding narrativo). |

> **Blindaje automático (`R08` y `R43 = 0`):** La escala rítmica estricta en `gap`/`padding*`/`margin*`, los principios de Proximidad Gestalt, *One Margin*, *Equal Padding*, interlineado `--leading-*` y aire táctil *Thumb Room >= 8px* están normados en **§27** y custodiados por `scripts/audit-design-rules.mjs` + `src/styles/espaciadoTipografia.test.ts`.

---

## 3. Sombras, Niveles, Alcance y Regla de Contención

El sistema de elevación traduce profundidad espacial en una escala de 5 niveles principales, más los estados semánticos de selección y la cápsula oficial.

### Tabla de Elevación y Alcance (Reach)

El **alcance** (`reach`) mide cuántos píxeles se extiende la sombra fuera de la caja perimetral del elemento.  
Fórmula conservadora de cálculo:  
$$\text{alcance} = |\text{offset-x}| + |\text{offset-y}| + \text{blur} + \max(\text{spread}, 0)$$  
Para sombras compuestas por múltiples capas, rige el valor máximo entre capas.

| Nivel Semántico | Token de Sombra | Alcance Light | Alcance Dark (*Tinta Nocturna y Plata*) | Alcance Máximo / Referencia |
| :--- | :--- | :--- | :--- | :--- |
| Píldora Activa | `--elevation-pill` | 8px | 10px | `10px` |
| Nivel 1 (Micro) | `--elevation-xs` | 3px | 5px | `5px` |
| Nivel 2 (Baja) | `--elevation-sm` | 8px | 20px | `20px` |
| Nivel 3 (Media) | `--elevation-md` | 22px | 38px | `38px` |
| Nivel 4 (Alta) | `--elevation-lg` | 46px | 56px | `56px` |
| Nivel 4 (Sheet móvil) | `--elevation-sheet` | 38px | 48px | `48px` |
| Nivel 5 (Máxima) | `--elevation-xl` | 66px | 80px | `80px` |
| Selección Tarjeta | `--elevation-selection` | 34px | 44px | `44px` |
| Selección en Modal | `--elevation-selection-modal` | 38px | 50px | `50px` |
| Selección en Carrusel | `--elevation-selection-carousel` | 18px | 20px | `20px` (`--carousel-reach-bottom` en `tokens.css`) |
| Foco de Error | `--elevation-focus-error` | 2px | 2px | `2px` |
| Navegación Flotante | `--elevation-floating-nav` | 44px | 38px | `44px` |
| Píldora Flotante | `--elevation-floating-pill` | 10px | 12px | `12px` |
| Píldora Flotante (Arrastre) | `--elevation-floating-pill-dragging` | 22px | 30px | `30px` |
| Panel Atmosférico | `--elevation-atmospheric` | 84px | 84px | `84px` |

Todos los tokens de sombra consumen `var(--shadow-color-rgb)` en Light (`13, 25, 45`) y en Dark Mode *"Tinta Nocturna y Plata"* (`2, 4, 10`, sombras amplias, suaves y difuminadas sin manchas negras densas ni biseles blancos). Para filtros SVG/PNG rigen exclusivamente los tokens monotónicos `--drop-shadow-xs`, `--drop-shadow-sm`, `--drop-shadow-md` y el token semántico de alto contraste `--drop-shadow-contrast` definidos en `src/styles/elevation.css` (prohibidos `filter: drop-shadow(...)` y `text-shadow` literales). El aire vertical de carruseles de selección se define en `src/styles/tokens.css` (`--carousel-reach-top: 10px`, `--carousel-reach-bottom: 20px`). El componente `Modal.tsx` emite automáticamente `data-elevation-context="modal"` para resolver `--elevation-selection-modal` en sus hijos `SelectableSurface`.

### Regla Fundamental de Contención
Un contenedor con `overflow: hidden`, `overflow: auto` o `overflow: clip` **debe tener un padding mayor o igual al alcance de la sombra mayor de sus hijos en ese eje**.  
> **Prohibición:** Queda terminantemente prohibido compensar cortes de sombra aplicando márgenes negativos (`margin: -...`).

---

## 4. Capas de Apilamiento (Z-Index)

El apilamiento z-index está estructurado por capas semánticas fijas. Todo contexto de apilamiento en Argentum debe referenciar exclusivamente estos tokens:

| Token | Valor | Propósito y Contexto de Apilamiento |
| :--- | :--- | :--- |
| `--z-raised` | `1` | Elementos ligeramente elevados sobre la base. |
| `--z-sticky` | `20` | Barras de filtros, encabezados y elementos sticky de página (debajo de blends y navbar). |
| `--z-blend` | `35` | Velos y difuminados perimetrales del shell (debajo de la navbar). |
| `--z-nav` | `40` | Barra de navegación principal (`AppLayout` desktopHeader y `MobileBottomNav`). |
| `--z-floating` | `50` | Controles flotantes fijos sobre la navegación (ej. `ThemeToggle`). |
| `--z-dropdown` | `100` | Menús desplegables y autocompletados sobre el contenido. |
| `--z-modal` | `500` | Diálogos modales y hojas deslizantes (`Modal`, drawers y sheets). |
| `--z-popover-top` | `550` | Desplegable o popover portalizado (encima de navbar y modales). |
| `--z-toast` | `600` | Notificaciones flotantes tipo toast y avisos críticos (`Sileo`, banner offline). |

> **Política de Z-Index (Regla R01):**  
> - Los valores enteros literales de `0` a `99` son **VÁLIDOS** para control de orden y apilamiento local dentro de un componente o subárbol aislado.  
> - A partir de `100` inclusive, o cualquier valor negativo menor a 0, debe utilizarse obligatoriamente un token semántico `var(--z-*)`.  
> - Todo selector con z-index fuera de ese rango es auditado y bloqueado por R01.

> **Contextos de Apilamiento (Stacking Context):** Un elemento con `z-index: 500` crea un nuevo contexto para sus hijos. Cualquier menú desplegable abierto dentro de un modal que deba montar en portal requiere `--z-popover-top` (550) para quedar indefectiblemente por encima del cuerpo del modal sin competir con toasts globales (`--z-toast: 600`).
> 
> **Filtros desplegables:** la barra de filtros lleva z-index var(--z-dropdown) y el listado nunca lleva z-index mayor.

---

## 5. Selector Cápsula Oficial (`SegmentedControl`)

### Excepción Permanente de Diseño: BalanceCard
El selector de moneda (Pesos/Dólares) del componente `BalanceCard` (`src/components/dashboard/BalanceCard/BalanceCard.tsx` y `BalanceCard.module.css`; clases `.currencyToggle`, `.currencyBtn`, `.currencyBtnActive`) conserva de forma permanente e inalterable su diseño redondeado original por directiva de producto de Sebastián. Queda estrictamente excluido de migraciones de selectores, remapeos de elevaciones y escalas de gap.

### Unificación Total de Selectores (Fase fv3r)
TODO selector de elección propio del producto (tabs, pills, toggles) usa la cápsula oficial `ui/SegmentedControl`, incluidas las pantallas Perfil, Herramientas, Admin y la página Diseño.
- **Excepciones permanentes:** `ui/SegmentedControl.*` y `components/dashboard/BalanceCard/**` (su `.currencyToggle` no se migra).
- **Controles no cápsula por naturaleza (no se migran):** Grilla de días del mes (`CicloFinancieroSelector` `.dayGrid`), muestras de color (`ColorPicker`), grilla de categorías (`CategoriaSelector` `.catGrid`), listas de filtros con muchas opciones desplegables (`FilterBar`), tarjetas de elección con contenido rico (`ui/SelectableSurface`, `PresupuestoModal` `.renewalOptions`, `CalculoCuotasResumen` `.planGrid`), y muestrarios comparativos del catálogo de diseño (`InteractiveDemos`).

El selector cápsula es el control oficial unificado para selección mutuamente excluyente (pestañas, tipos de movimiento, métodos de pago, filtros, frecuencias, etc.). Corresponde a la cápsula de la "Opción 1" de la página admin Diseño (sin pista, sin card, sin fondo detrás), con el botón elegido en `var(--primary)` y texto blanco; la "Opción 4" tiene pista o card y NO es la oficial.
Diseño final sin pista contenedora (sin card ni fondo detrás de los botones): botones sueltos en fila con gap 6px (`--selector-gap`). El botón inactivo no tiene fondo ni borde, con texto gris (`var(--text-2)`), 13px y peso 600. El botón elegido se destaca con fondo `var(--primary)`, texto `#FFFFFF`, peso 700 y sombra suave `var(--elevation-pill)` (alcance 8px), idéntico al punto activo del indicador de pasos. El hover sobre botones inactivos solo cambia el color del texto a `var(--text)` sin aplicar fondo.
ui/SegmentedControl ES la cápsula de la "Opción 1" de la página admin Diseño (sin pista, sin card, sin fondo detrás), con el botón elegido en `var(--primary)` y texto blanco por decisión de Sebastián del 17/10; la "Opción 4" tiene pista o card y NO es la oficial.

### Tokens y Medidas del Selector
- `--radius-selector-pill`: `8px` (radio del botón de selección).
- `--selector-gap`: `var(--space-icon)` (`6px`).
- `--selector-pill-h-sm`: `28px` (compacto para barras de tarjeta y filtros).
- `--selector-pill-h`: `32px` (tamaño por defecto `md`, pestañas/navegación de página e inline).
- `--selector-pill-h-lg`: `36px` (grande para modales, drawers y formularios).
- `--selector-pill-h-stacked`: `44px` (modo vertical o apilado con descripción o ícono superior).
- `--selector-touch`: `44px` (zona de toque mínima extendida por fuera con `.pill::before`).
- `--selector-pill-bg-active`: `var(--primary)`.
- `--selector-pill-text-active`: `#FFFFFF`.

**Reglas de Columnas, Una Línea y Tres Tamaños (FS1):**
1. **Columnas del mismo ancho y una línea en desktop:** En desktop (`>= 768px`), un grupo inline va en columnas iguales en una sola línea (`grid-auto-flow: column; grid-auto-columns: 1fr`, `white-space: nowrap`, sin `flex: 1 1 0`); en celular (`< 768px`), un grupo inline que no entra pasa a la fila siguiente (`display: flex; flex-wrap: wrap`, `flex: 1 1 auto`, `min-width: min(max-content, 100%)`), partiendo la etiqueta solo si un botón solo no entra en el contenedor.
2. **Desborde de grupo en desktop:** Si la cápsula inline no entra en el ancho disponible en desktop, no parte las etiquetas: el contenedor padre con `flex-wrap: wrap` pasa el grupo entero a la fila inferior.
3. **Comportamiento de `fullWidth`, `wrap` y `stacked`:** Con `fullWidth`, el grupo ocupa el 100% y reparte columnas con `grid-auto-columns: minmax(0, 1fr)`, permitiendo partir texto (`white-space: normal`) si una etiqueta no entra en su columna, nunca con puntos suspensivos (`ellipsis`) ni `overflow: hidden`. `fullWidth` y `wrap` solo fijan relleno horizontal (`padding-inline`) para que el relleno vertical dependa siempre del tamaño. `layout="stacked"` conserva `44px` de alto.
4. **Zona de toque separada del tamaño visual (FS1C):** La altura visual no cambia con `pointer: coarse`; cada `.pill` usa `position: relative` y extiende su zona de toque a `44px` por fuera mediante `.pill::before` (`--selector-touch: 44px`). El contenedor decide el tamaño (`sm` barra de tarjeta/filtro, `md` navegación de página, `lg` modal/drawer/formulario).

| Tamaño (`size`) | Alto visual | Relleno | Zona de toque | Contenedor asignado |
| :--- | :--- | :--- | :--- | :--- |
| `sm` | `28px` | `3px 10px` | `44px` | Barras de tarjeta y barras de filtro |
| `md` (default) | `32px` | `4px 12px` | `44px` | Pestañas/navegación de página y paneles admin |
| `lg` | `36px` | `5px 14px` | `44px` | Modales, drawers y formularios (`stacked`: `44px`) |

*(Nota: radio `8px`, tamaño de letra `13px`, colores, sombra `--elevation-pill` y separación `--selector-gap` son iguales en los tres tamaños.)*

### Propiedad opcional `description`
El tipo `SegmentedControlOption` admite la prop opcional `description?: string`:
- **Para qué sirve:** Renderiza una segunda línea de texto auxiliar bajo la etiqueta (`label`) dentro de un contenedor en columna (`.text`), con tipografía compacta (11px), peso 500, opacidad 0.8 y ellipsis en caso de desborde.
- **Cuándo usarla:** Especialmente útil en modos apilados (`layout="stacked"`) donde se requiera exhibir un valor asociado o dato numérico complementario (por ejemplo, cotizaciones de divisas como `$ 1.234` debajo de la denominación `MEP` o `BLUE`) evitando truncamientos horizontales en modales angostos.
- **Carácter opcional:** Si no se define `description`, el DOM conserva la estructura estándar de una sola línea (`span.label`) sin envoltorio adicional.

### Propiedad opcional `badge`
El tipo `SegmentedControlOption` admite la prop opcional `badge?: number | string`:
- **Para qué sirve:** Renderiza un indicador compacto con fondo adaptativo (`.badge`) inmediatamente después de la etiqueta.
- **Cuándo usarlo:** Contador junto a la etiqueta (por ejemplo, número de transacciones o registros de historial en pestañas).
- **Carácter opcional:** Si no se define `badge`, no se genera ningún elemento adicional.

### Layout multilínea `wrap`
El componente `SegmentedControl` admite la opción `layout="wrap"` (además de `'inline'` y `'stacked'`):
- **Para qué sirve:** Distribuye los botones del selector en varias filas (`flex-wrap: wrap`) con autoajuste flexible (`flex: 1 1 auto`) y espaciado horizontal padding `--space-md`.
- **Cuándo usarlo:** Listas de 4 o más opciones que no entran en una fila (por ejemplo, frecuencias de cobro como mensual, bimestral, trimestral, semestral, anual).

### Estado de Migración a SegmentedControl
| Ubicación | Componente / Selector | Estado | Observación |
| :--- | :--- | :--- | :--- |
| `BalanceCard.tsx` | Toggle de Moneda (Pesos / Dólares) | Excepción explícita | Se preserva el diseño original redondeado con píldora blanca activa y track translúcido (.currencyToggle / .currencyBtn) por preferencia visual expresa de Sebastián. NO migrar a SegmentedControl. |
| `CicloFinancieroSelector.tsx` | Días Frecuentes (Presets Rápidos) | Migrado | `fullWidth={false}`, `layout="inline"`. Limpieza de `.quickDayBtn`, `.quickDayBtnActive`. |
| `CicloFinancieroSelector.tsx` | Modo, Calendario y Reglas hábiles | No migrado | No es selector de opciones excluyentes de texto corto: tarjetas explicativas con subtítulos y grilla 1..31. |
| `GoalDetailModal.tsx` | Pill de Moneda | No migrado | Badge informativo de solo lectura (`<span>`), no es un control interactivo de selección. |
| `PresupuestoDetailModal.tsx` | Pills de Moneda y Período | No migrado | Badges informativos de solo lectura (`<span>`), no son controles interactivos de selección. |
| `PresupuestoModal.tsx` | Atajos de Categorías (`presetsBar`) y `catCard*` | No migrado | Atajos por lote sobre estado multiselección con acción "Limpiar", y tarjetas colapsables con subcategorías. |
| `PagarResumenModal.tsx` | Chips de Monto Rápido (`quickChipsRow`) | No migrado | Atajos para prellenar input numérico libre (`MontoInput`); el modal ya usa `SegmentedControl` para `tipoPago`. |
| `FilterBar.tsx` | Presets de fecha y submit `Aplicar` | No migrado | Selector de tipo ya usa `SegmentedControl`; `typePillActive` eliminado del submit; presets de fecha son acciones rápidas de popover. |
| `TabFinanzas.tsx` | Selector de Moneda Principal (Pesos / Dólares) | Migrado | `fullWidth={false}` en página de usuario. Limpieza de `.currencySelectGrid`, `.currencyOptionCard`. |
| `DashboardPage.tsx` | Tabs de unidad ($ / %) | No migrado | Requiere modificar `DashboardPage.parte1.css` fuera de permitidas.txt. |
| `TabFinanzas.tsx` | Tarjetas de Tipo de Dólar | No migrado | Grilla de tarjetas informativas complejas con cotizaciones dinámicas (compra/venta). |

### Ejemplo Canónico de Uso en React:
```tsx
import SegmentedControl, { type SegmentedControlOption } from '@/components/ui/SegmentedControl'
import { useState } from 'react'

type TipoMovimiento = 'gasto' | 'ingreso'

const OPCIONES: SegmentedControlOption<TipoMovimiento>[] = [
  { value: 'gasto', label: 'Gasto' },
  { value: 'ingreso', label: 'Ingreso' },
]

export function FiltroTipo() {
  const [tipo, setTipo] = useState<TipoMovimiento>('gasto')

  return (
    <SegmentedControl
      options={OPCIONES}
      value={tipo}
      onChange={setTipo}
      fullWidth
      ariaLabel="Seleccionar tipo de transacción"
    />
  )
}
```

---

## 6. Sistema Unificado de Botones y Controles (`ui/Button`, `ui/ButtonLink`, `ui/IconButton`)

Todos los disparadores de acción, enlaces con apariencia de botón y botones solo de ícono del producto se construyen sobre la tríada canónica exportada desde `@/components/ui`, **sin bordes ni recuadros** (`border: none`) por defecto:

### 6.1 `<Button>` (`src/components/ui/Button/Button.tsx`)
- **Variantes semánticas WCAG 2.2 AA (Light y Dark Mode):**
  - `primary`: Acción principal (`var(--primary)`, texto `#FFFFFF`, sin borde).
  - `secondary`: Acción secundaria neutral con relleno suave (`var(--surface-alt)`, texto `var(--text)`, sin borde).
  - `ghost`: Acción discreta o contextual (fondo transparente, sin borde, hover en `var(--surface-alt)`).
  - `danger`: Acción destructiva sólida (`var(--error-solid)`, texto `#FFFFFF`, contraste ≥ 4.5:1 en Light y Dark).
  - `danger-ghost`: Acción destructiva sutil / terciaria (fondo transparente, texto `var(--error)`, sin borde).
  - `outline`: Variante heredada acotada únicamente a `Button.module.css` (no usar como default; preferir `secondary` o `ghost`).
- **Escala de tamaños (`size`) con área táctil ≥ 44px:**
  - `sm`: `36px` (`--control-h-sm`, área táctil extendida a `44px` vía `::before`, ícono `14px`).
  - `md` (default): `44px` (`--control-h`, ícono `16px`).
  - `lg`: `48px` (ícono `18px`).
- **Formas (`shape`):**
  - `rounded` (default): `var(--control-radius)` (`12px`) — pies de modal, formularios y botones de ancho completo en cards.
  - `pill`: `9999px` — cabeceras de página, acciones inline compactas, banners y CTAs de autenticación.
- **Props y accesibilidad:** extiende `ButtonHTMLAttributes<HTMLButtonElement>` con `forwardRef`, `type="button"` por defecto, `leftIcon` / `rightIcon` con compensación óptica horizontal (`-2px`), `fullWidth`, y `loading` accesible (`aria-busy="true"` + `aria-disabled="true"` con ancho estable sin expulsar el foco del teclado).

### 6.2 `<ButtonLink>` (`src/components/ui/Button/ButtonLink.tsx`)
- Comparte exactamente `Button.module.css` (`variant`, `size`, `shape`, `fullWidth`, `leftIcon`, `rightIcon`) sobre `<Link to={...}>` de React Router o `<a href={...}>` externo/descarga, eliminando clases duplicadas de enlaces-botón (`.primaryButton`, `.submitBtn`, `.whatsappBannerBtn`, `.seeAll`, `.actionBtn`).

### 6.3 `<IconButton>` (`src/components/ui/IconButton/IconButton.tsx`)
- **100% circular (`border-radius: 50%`), sin bordes (`border: none`)** y con área táctil garantizada ≥ 44×44px mediante `::before`.
- **Etiqueta accesible obligatoria:** `aria-label` es requerido por contrato TypeScript (custodiado además por `AC.10`).
- **Variantes:** `ghost` (default), `subtle` (fondo `var(--surface-alt)`), `danger-ghost` (`var(--error)`) y `close` (botón canónico de cierre con `X` automática, cumple R37/U7).
- **Tamaños:** `sm` (`28px`), `md` (`32px`, default) y `lg` (`40px`).

### 6.4 `<ModalFooter>` y `SegmentedControl`
- **Pie de modal (`<ModalFooter>`):** exactamente 1 o 2 botones con `shape="rounded"` (`12px`) y sin línea divisoria superior (`R07 = 0`). Con dos botones: secundario (`flex: 1`) + principal (`flex: 2`), `gap: var(--modal-footer-btn-gap)` (`12px`, `R33 = 0`) y `padding-bottom: var(--modal-footer-pad-bottom)`.
- **Selector segmentado (`SegmentedControl`):** riel sin borde (`border: none`), indicador deslizable con arrastre elástico tipo iOS y área táctil extendida de `44px`.

### 6.5 Candados Automáticos Anti-Regresión (`R39`, `R40`, `AC.10`)
- **`R39` (`scripts/audit-design-rules.mjs`):** prohíbe `border-radius` distinto de `50%`/`9999px` en `IconButton` o botones icon-only, y prohíbe `border` distinto de `none`/`0` en clases de botones estándar fuera de `Button.module.css` (`.outline`), `SegmentedControl`, `SelectInput` y controles de input/selección especializados (`R39 = 0`).
- **`R40` (`scripts/audit-design-rules.mjs`):** prohíbe `<button>` nativos sin atributo `type` explícito (`"button"`, `"submit"` o `"reset"`) en todo `src/**/*.tsx` (`R40 = 0`).
- **`AC.10` (`src/styles/accesibilidad.test.ts`):** exige que todo `<button>` nativo o `<IconButton>` sin texto visible directo (icon-only / solo SVG) declare `aria-label` o `aria-labelledby`.

---

## 7. Anatomía Unificada del Modal y Sistema de Espaciado

### Fundamento y Principios de Diseño
El sistema de espaciado para formularios, modales y hojas inferiores de Argentum se basa en las mejores prácticas internacionales de diseño de interacción y sistemas de diseño de gobierno e industria, fundamentadas en el principio de proximidad de Gestalt (la relación espacial comunica relación semántica con una razón de distancias de al menos 2:1 entre niveles jerárquicos):
- **Scottish Government Design System — Form Spacing:** [designsystem.gov.scot/guidance/forms/form-spacing](https://designsystem.gov.scot/guidance/forms/form-spacing) (separaciones consistentes entre etiqueta-campo y grupos de campos).
- **Hennepin County Design System — Spacing and Sizing in Forms:** [hennepincounty.gov/design-system/patterns/forms/spacing-sizing](https://hennepincounty.gov/design-system/patterns/forms/spacing-sizing) (distancia entre campos 24px o 50-75% de la altura del control; secciones al doble o triple).
- **Phoenix Group — Compound Design System:** [compound.thephoenixgroup.com](https://compound.thephoenixgroup.com) (etiqueta a campo 8px, entre grupos de campos 16px, entre fieldsets 16-32px, último campo a botones 32px, error a siguiente grupo 16px).
- **Liferay Lexicon — Forms Design Pattern:** [liferay.design/lexicon/core-components/forms](https://liferay.design/lexicon/core-components/forms) (relleno 24px escritorio / 16px móvil, 24px entre componentes consecutivos, 48px/32px título a formulario).
- **IBM Carbon Design System — Form Style:** [carbondesignsystem.com/components/form/style](https://carbondesignsystem.com/components/form/style) (escala estructurada y ritmo vertical predecible).
- **Ontario Design System — Spacing:** [designsystem.ontario.ca](https://designsystem.ontario.ca) (etiquetas vinculadas estrechamente a sus controles en base 8px).
- **Nielsen Norman Group — Web Form Design Best Practices:** [nngroup.com/articles/web-form-design](https://nngroup.com/articles/web-form-design) (la etiqueta debe estar perceptiblemente más cerca de su campo que de cualquier otro elemento; una sola columna de lectura).

### Escala Canónica de Espaciado en Modales (Sistema v3 por Relación)
El sistema de espaciado para formularios, modales y hojas inferiores de Argentum se basa en el principio de proximidad de Gestalt (el espacio entre elementos comunica su grado de relación semántica; cosas relacionadas van juntas, cosas distintas separadas):

| Token | Valor | Propósito Semántico |
| :--- | :--- | :--- |
| `--modal-label-gap` | `8px` | Separación vertical entre etiqueta, texto de ayuda o mensaje de error y su control. El texto de ayuda va adentro del campo. |
| `--modal-option-gap` | `8px` | Separación entre ítems de una misma pregunta: filas de opciones/toggles, radios, chips, tarjetas de lista corta, pestañas (`[data-modal-options]`). |
| `--modal-field-gap` | `12px` | Separación vertical entre campos consecutivos dentro del mismo bloque temático (misma pregunta o tema). |
| `--modal-block-gap` | `clamp(18px, calc(15.6471px + 0.7353vw), 24px)` (`18px` en 320px hasta `24px` en escritorio) | Separación vertical fluida entre bloques temáticos independientes (preguntas distintas). Garantiza razón Gestalt `>= 2:1` respecto a `--modal-label-gap` (`8px`). |
| `--modal-section-title-gap` | `var(--space-sm)` (`8px`) | Separación vertical entre el subtítulo de un bloque y su primer elemento. |
| `--modal-header-gap` | `20px` | Separación vertical entre el encabezado del modal y el primer bloque de contenido. |
| `--modal-footer-gap` | `24px` | Separación vertical entre el último bloque de contenido y la botonera del pie (footer). |
| `--modal-footer-btn-gap` | `12px` | Separación (gap) horizontal o vertical entre los botones de acción del footer. |
| `--modal-footer-pad-bottom` | `max(24px, calc(env(safe-area-inset-bottom, 0px) + 16px))` (`< 768px` / `max-width: 767.98px`); `20px` (`--space-xl`, `>= 768px`) | Margen inferior del pie de modales y hojas hacia el borde. En móvil suma 16px al área segura (mínimo 24px) para despejar vidrios templados, fundas y el borde inferior donde el toque es menos preciso. |
| `--modal-pad-x` | `20px` | Relleno lateral uniforme en el cuerpo y pie del modal. |

Regla de Gestalt: ninguna distancia entre campos (`12px`) puede ser mayor o igual que la distancia entre bloques (`18px–24px`), y la distancia entre bloques mantiene razón `>= 2:1` frente a `--modal-label-gap` (`8px`). Los grupos de opciones (`8px`) y las etiquetas/ayudas (`8px`) se mantienen cohesionados con su control.

### Mecanismo Único por Atributos de Marcado
Para evitar CSS duplicado o ad-hoc en cada modal, el espaciado se gobierna centralizadamente desde `Modal.module.css` mediante atributos HTML semánticos:
- `[data-modal-frame]`: Contenedores estructurales (slide, `modalContainer`, `formContainer`, `slidesContainer`, `mobileDrawerContainer`, etc.). Aplica `display: flex; flex-direction: column; gap: 0; width: 100%; min-height: 0;`. Header, cuerpo y footer se separan exclusivamente por sus tokens normativos, nunca por gap del frame estructural.
- `[data-modal-stack]`: SOLO el contenedor del CUERPO del modal (el área de contenido scrolleable o editable). Gap = `--modal-block-gap` (fluido 18px–24px). NUNCA en contenedores estructurales ni en elementos que contengan directamente header o footer (R26 = 0).
- `[data-modal-block]`: Contenedor de un grupo de elementos de UNA sola pregunta o tema con gap `--modal-field-gap` (12px). Un aviso/alerta que comenta al grupo va dentro del mismo bloque a 12px.
- `[data-modal-field]`: Contenedor de control + su etiqueta/ayuda/error con gap `--modal-label-gap` (8px). El texto de ayuda vive DENTRO del campo, debajo del control, sin márgenes propios inline.
- `[data-modal-options]`: Contenedor de lista de ítems de una misma pregunta (toggles, tarjetas de opción, radios, chips) con gap `--modal-option-gap` (8px).
- `[data-modal-section-title]`: Subtítulo o encabezado de bloque; aplica `margin-bottom: var(--modal-section-title-gap)` (`8px`).
- `[data-modal-delete]`: Identifica la acción destructiva de eliminar la entidad del modal (regla **F2**); se ubica exclusivamente como último elemento del contenido (último bloque), nunca en el encabezado ni en el pie.
- **Prohibición de estilos inline en modales (R27):** Queda terminantemente prohibido usar estilos inline con `margin` o `padding` vertical para forzar separaciones dentro de modales; el ritmo visual se gobierna exclusivamente por los tokens y atributos del sistema.

### Reglas Canónicas de Acciones, Pie y Encabezado de Modales y Hojas (F1–F4)

Aplica a **todos** los modales y hojas (`sheets`/`drawers`) del frontend (incluido `pages/admin`):

- **F1 (Pie de modal):** El pie lleva como mucho **dos** botones: el secundario (`flex: 1`) y el principal (`flex: 2`), usando los tokens del pie (`--control-h`, `--control-radius`, `--modal-footer-gap`, `--modal-footer-btn-gap`, `--modal-footer-pad-bottom`). Si hay un solo botón en el pie, ocupa todo el ancho (`flex: 1`). Prohibido incluir íconos sueltos de acción en el pie.
- **F2 (Acción destructiva "Eliminar"):** Eliminar va siempre como último elemento del contenido (último bloque, con `data-modal-delete`), nunca en el encabezado ni en el pie: botón de texto con ícono `Trash2` y el texto `"Eliminar <entidad>"` (ej. `"Eliminar presupuesto"`, `"Eliminar meta"`, `"Eliminar movimiento"`, `"Eliminar compra"`, `"Eliminar transacción"`, `"Eliminar esta cuota"`, `"Eliminar factura"`), en color de error (`var(--error)`), ancho completo, alineado a la izquierda, sin fondo en reposo y altura `--control-h`. Siempre solicita confirmación mediante el diálogo correspondiente (`confirm` de `useModal` o confirmación propia del módulo).
- **F3 (Acciones terciarias):** Toda otra acción que no es ni la principal ni la secundaria (ej. `"Pausar presupuesto"` / `"Reanudar presupuesto"`, `"Pausar meta"` / `"Reanudar meta"`, `"Cancelar cuota"` / `"Cancelar cuotas"`) se ubica en ese mismo último bloque del contenido, arriba de Eliminar, con el mismo formato de botón de texto full-width alineado a la izquierda en color de texto normal (`var(--text)`).
- **F4 (Encabezado):** El encabezado lleva únicamente el título (junto a datos informativos si corresponden, como contadores de no leídas), la navegación entre pasos o vistas (`backBtn` / `nextSlideBtn`) y el botón de cerrar (`X`). Ninguna acción destructiva o de configuración se coloca en el encabezado.

#### Casos fijos
- `PresupuestoDetailModal`: pie con un solo botón principal `"Editar presupuesto"` a lo ancho; último bloque del contenido con `"Pausar presupuesto"` / `"Reanudar presupuesto"` y `"Eliminar presupuesto"`.
- `GoalDetailModal`: pie con `"Editar"` (secundario, `flex: 1`) y `"Aportar dinero"` / `"Gestionar fondos"` (principal, `flex: 2`); último bloque del contenido con `"Pausar meta"` / `"Reanudar meta"` (cuando no está cumplida) y `"Eliminar meta"`.
- `PresupuestoModal` (en edición): `"Eliminar presupuesto"` al final del contenido del Paso 1 (fuera del encabezado).
- `QueEsEstaPlataModal`: `"Eliminar movimiento"` al final del contenido (fuera del título); pie `Cancelar` + `Guardar`.
- `GrupoCuotasDetalleModal` (detalle de compra): pie `"Editar"` (secundario) + acción de pago (`"Adelantar cuota"` / `"Adelantar cuotas"` / `"Prepagar"`) como principal, o solo `"Editar"` a lo ancho si no hay cuotas pendientes; último bloque del contenido con `"Cancelar cuota"` / `"Cancelar cuotas"` arriba de `"Eliminar compra"`.
- `ActualizarSaldoModal` (Paso 2 con diferencia): pie con `"Ajustar el saldo"` y `"Cargar lo que falta"` / `"Cargar un ingreso"` manteniendo su jerarquía; flecha `"Volver"` en el encabezado y nota explicativa del ajuste al final del contenido.
- `TransaccionModal` (en edición): `"Eliminar transacción"` / `"Eliminar esta cuota"` al final del contenido de Paso 1 y Paso 3; pie del Paso 1 siempre `Cancelar` + `Continuar`.
- `NotificacionesDrawer`: `"Configurar avisos"` en el renglón de acciones sobre la lista (junto a `"Marcar todas como leídas"`), fuera del encabezado.
- `FacturaPanel`: acción principal en el pie con `ModalFooter` (`"Ya la pagué"` o `"No la pagué"`); `"Eliminar factura"` al final del contenido con `confirm` de `useModal`.

#### Excepciones a F1–F4
- Modales cuya única función es confirmar un borrado o baja definitiva (`ConfirmModal`, `EliminarCuentaModal`, `IdentidadModal` en modo eliminar): su botón destructivo de confirmación permanece en el pie.
- Selectores de fecha y hora (`DateInput` y `TimeInput`, incluida su presentación en hoja de celular): quedan exceptuados de **F1** por tratarse de selectores de valor y no de modales de acción.

### Estructura Canónica del Modal

1. **Indicador de Pasos Superior (`stepDots`):**
   - Fijo en la parte superior del modal a través de la prop opcional `stepDots={{ total, current }}` (current empieza en 0).
   - Si el modal tiene **una sola etapa** (`total <= 1`), NO se muestran puntos de paso.
   - Con `total > 1`, se expone como un contenedor accesible `role="progressbar"` con `aria-valuenow`, `aria-valuemin="1"`, `aria-valuemax` y `aria-label="Paso X de Y"`.
   - Tokens: `--stepdots-pad`, `--stepdot-height` (5px), `--stepdot-active-width` (20px), `--stepdot-inactive-width` (6px), `--stepdot-gap` (`var(--space-icon)` = 6px). Definición única en `Modal.module.css`.
2. **Encabezado y Contenido:**
   - `--modal-pad-x`: `20px` lateral.
   - `--modal-header-gap`: `20px` de separación hacia el contenido.
   - `--modal-radius`: `var(--radius-modal)` (`20px`).
   - `--modal-max-h`: `90dvh` (solo unidades dvh en modales y hojas).
   - Altura fluida por contenido scrolleable interno con footer fijo; en todo modal con pie fijo, el `padding-bottom` del cuerpo con scroll (en escritorio y en móvil) debe ser `var(--modal-footer-gap)` (`24px`) para que el último bloque se vea completo por encima del pie al llegar al final del scroll (**D-C2.4**).
3. **Acciones Destructivas y Terciarias:**
   - Botón de texto `[data-modal-delete]` al final del último bloque de contenido con confirmación (regla **F2**), y acciones terciarias arriba de este en el mismo bloque (regla **F3**), nunca compartiendo el pie ni el encabezado (salvo las excepciones listadas arriba).
4. **Footer:**
   - Implementado mediante `ModalFooter` (`secondary?: ReactNode`, `primary: ReactNode`) o la estructura equivalente con sus tokens.
   - Como máximo dos botones: secundario (`flex: 1`) y principal (`flex: 2`), o botón único a lo ancho (`flex: 1`) (regla **F1**). Sin íconos sueltos en el pie.
   - Separación hacia el contenido: `var(--modal-footer-gap)` (`24px`).
   - Gap entre botones: `var(--modal-footer-btn-gap)` (`12px`).
   - Sin borde divisor superior (`border-top: none`).
5. **Apilamiento y Cierre de Modales Múltiples:**
   - Soporte para modales y hojas anidadas (por ejemplo selectores de fecha o país abiertos desde un modal):
   - Contador de bloqueo de scroll a nivel de módulo en `Modal.tsx` (`activeModalsCount`) que restaura el scroll del body solo al desmontar el último modal abierto.
   - Pila de escape (`modalEscapeStack`) que garantiza que al presionar la tecla `Escape` se cierre exclusivamente el modal superior (último montado) sin cerrar el modal inferior.
   - Overlay unificado en capa `z-index: var(--z-modal)`.

### Ejemplo Canónico de Uso en React:
```tsx
<Modal
  isOpen={isOpen}
  onClose={onClose}
  title="Título"
  stepDots={{ total: 2, current: 0 }}
  footer={
    <ModalFooter
      secondary={<Button variant="secondary" onClick={onClose}>Cancelar</Button>}
      primary={<Button onClick={guardar}>Confirmar</Button>}
    />
  }
>
  <div>Contenido del modal</div>
</Modal>
```

> **Altura de modales y modales de varios pasos:** todos los modales resuelven su altura exclusivamente mediante CSS (`max-height: var(--modal-max-h); overflow: hidden; min-height: 0;`), con el cuerpo scrolleando por dentro (`overflow-y: auto; flex: 1;`) y el footer siempre visible fijo al fondo (`flex-shrink: 0;`). Sin mediciones en JS ni hooks de altura adaptativa (100% de los modales migrados del hook `useAdaptiveModalHeight` al patrón CSS estándar). En modales de varios pasos, el paso activo va en el flujo normal y los inactivos en absolute y ocultos. Los pasos de un modal no tienen alto fijo; alto por contenido con tope var(--modal-max-h); en modales y hojas solo dvh.

OBLIGATORIO (desde fase_j4d, 30/11/2026): todo modal u hoja, nuevo o cambiado, mide lo que mide su
contenido con tope var(--modal-max-h); prohibidos los altos fijos, los mínimos que lo inflan, los
rellenos grandes abajo y las listas con barra propia dentro del cuerpo. Lo controla
src/components/ui/Modal/alturaModales.test.ts (npm run audit:modales), que corre antes de cada
push, en el CI y en el build de Cloudflare: si falla, no se puede pushear ni publicar. Nunca se
desactiva, nunca se saltea (git push --no-verify está prohibido) y una excepción nueva solo entra
en su lista EXCEPCIONES con motivo aprobado por Sebastián.

Control automático: src/components/ui/Modal/alturaModales.test.ts (fase_j4d). Las únicas medidas
fijas permitidas dentro de un modal están en su lista EXCEPCIONES; agregar una exige motivo.

### Carrusel Canónico Único (`[data-modal-carousel]`)
Todos los carruseles horizontales de tarjetas de billeteras o crédito dentro de modales se definen de manera unificada mediante atributos semánticos en `Modal.module.css`:
- **Scroller (`[data-modal-carousel]`):**
  - Desplazamiento horizontal con `overflow-x: auto; overflow-y: hidden;`.
  - Sangrado lateral *full-bleed*: `margin-inline: calc(-1 * var(--modal-pad-x))` con comentario `r03-ok`, compensado exactamente con `padding-inline: var(--modal-pad-x)` y `scroll-padding-inline: var(--modal-pad-x)`. La primera card queda perfectamente alineada al contenido (a 20px) y al deslizar se ve continua hasta el borde del modal.
  - Alojamiento vertical de sombras: `padding-top: var(--carousel-reach-top)` (10px) y `padding-bottom: var(--carousel-reach-bottom)` (20px), correspondientes al alcance real y levantamiento de `--elevation-selection-carousel` en Light y Dark Mode.
  - Compensación vertical sin agrandar el layout: `margin-top: calc(-1 * var(--carousel-reach-top))` y `margin-bottom: calc(-1 * var(--carousel-reach-bottom))` con el comentario normativo de patrón (4): `/* r03-ok: compensa el padding que aloja la sombra de selección para que el carrusel mida lo mismo que sus cards */`.
  - Resultado: la distancia visible de la etiqueta a la card es exactamente `--modal-label-gap` (8px) y de la card al siguiente bloque es `--modal-block-gap` (fluido 18px–24px) o `--modal-footer-gap` (24px), sin holguras sobrantes.
- **Pista (`[data-modal-carousel-track]`):**
  - Flexbox en fila con `gap: 12px` y `scroll-snap-type: x mandatory`.
  - Centrado automático cuando hay una sola card (`carouselCenter`) y alineación al inicio (`carouselStart`) cuando hay varias.
  - Prohibido crear clases duplicadas como `.billeterasCarouselScroller`, `.billeteraSelectWrap`, `.tarjetaSelectWrap` o overrides `:global(.wc*)` en modales (custodiado por regla R23).

### Card de Billetera Unificada (`BilleteraCard`)
El componente `BilleteraCard` soporta dos variantes unificadas:
1. `variant="full"` (por defecto): Geometría inalterable para la página Billeteras y su pila de tarjetas móviles (con menú kebab, navegación y frontCard activa).
2. `variant="select"`: Variante estándar obligatoria para todo carrusel o selector en modales:
   - Proporción estricta de tarjeta ID-1 (1.65 / 1).
   - Ancho fluido gobernado por contenedor: `width: min(clamp(var(--select-card-w-min, 208px), 72cqi, var(--select-card-w-max, 248px)), calc(100cqi - 48px))` sobre `[data-modal-carousel]` (`container-type: inline-size`).
   - Pisos tipográficos de legibilidad estricta: `.selectTipo` piso 10px (`clamp(10px, 4.4cqi, 10.5px)`) y `.selectMonedaBadge` piso 9px (`clamp(9px, 4cqi, 9.5px)`).
   - Dimensionamiento interno escalable mediante Container Queries (`container-type: inline-size` y unidades `cqi`).
   - Contenido unificado: Logo circular de 28px, nombre en una línea con ellipsis, estrella de billetera principal o ícono de inversión, y slot opcional para insignias contextuales (ej. "Cuenta en pesos"). Sin kebab ni botones de navegación.
   - Zona inferior: Línea de metadatos con el tipo ("Cuenta", "Efectivo", "Inversión") y chip de moneda ("ARS" / "USD"), y el saldo principal grande en formato tabular que nunca se corta.
   - La previsualización de tarjetas de crédito (`RealCardPreview`) adopta la misma proporción 1.65:1 y dimensiones para convivir armónicamente en carruseles mixtos.

### Criterio de Scroll Legítimo y Form Body Único (Decisión 4)
- **Scroll Único del Modal Base:** En formularios y diálogos estándar, el scroll vertical es único y reside exclusivamente en el contenedor `.content` del `Modal` base. Se prohíbe el doble scroll interno en `.formBody`, slides o pasos de formulario (`overflow-y: auto` ilegítimo).
- **Excepciones Legítimas Acotadas por Diseño:** Un `overflow-y: auto` propio es legítimo únicamente en:
  1. Catálogos y pickers de selección acotados con buscador (ej. `BankPickerModal.pickerBody`, `SearchModal`).
  2. Listas de cuentas o entidades dentro de filtros (ej. `TransferenciasFilterMobileModal.accountsList` con max-height).
  3. Feeds de actividad o notificaciones (ej. `NotificacionesDrawer.scrollArea`).
  4. Historiales temporales y áreas de recorte (ej. `BudgetHistoryModal`, `FotoCropModal`).
- **Paddings Internos de Sub-tarjetas vs Duplicados Perimetrales:** Se distingue estrictamente el padding interno de tarjetas o acordeones (ej. `.opcionesAvanzadasContent { padding: 14px }` en `EditBilleteraModal`), el cual es justificado, del padding perimetral que duplica los márgenes del modal base (eliminado en `ModalErrorBoundary`, `BalanceCicloModal`, `ProyeccionModal`, etc.).

### Ícono de Movimiento Unificado (`MovimientoAvatar` y `resolverVisualMovimiento`)
Todo listado o fila de transacciones, cuotas o movimientos debe utilizar exclusivamente el componente canónico `ui/MovimientoAvatar`, alimentado por la función pura `resolverVisualMovimiento(entrada)` (`src/lib/utils/movimientoVisual.utils.ts`).  
El orden estricto de resolución es:
- **S1 (Suscripciones):** Si el movimiento proviene de una suscripción (`suscripcion_id`, cuota de grupo con suscripción, o coincidencia exacta de descripción con el catálogo), muestra el logo oficial de la marca vía `findServicioCatalogo(nombre)`. Si es una suscripción sin logo o genérica (ej. "Gimnasio"), recurre al `SubcategoriaIcon` de su subcategoría.
- **S2 (Aportes/Retiros de Metas):** Ícono unificado `Target` en todos los listados (eliminando inconsistencias con íconos genéricos de ahorro).
- **S3 (Subcategoría específica):** `SubcategoriaIcon` correspondiente a la subcategoría del movimiento.
- **S4 (Subcategoría general u otros):** `CategoriaIcon` de la categoría padre (o ícono por defecto).
- **S5 (Movimientos pendientes de IA):** Ícono por defecto con distintivo de chispa.
- **S6 (Transferencias):** Ícono vectorial propio de transferencia.
Prohibido renderizar íconos de subcategoría o categoría directamente dentro de bucles `.map` de movimientos fuera de `MovimientoAvatar` (regla R24).

#### Caché de Suscripciones (Decisión 6)
`MovimientoAvatar` dispara en su primer montaje la carga compartida de suscripciones vía una única promesa (`getCachedSuscripciones()`), incluso cuando el movimiento no incluye `suscripcion_id`, permitiendo matchear por nombre servicios como Netflix en el Dashboard. Dicha caché se invalida reactivamente llamando a `setCachedSuscripciones(data)` desde `SuscripcionesPage` y `SuscripcionModal` tras crear, modificar o eliminar registros.

### Regla Canónica para Inputs de Monto (`MontoInput`)
Todo campo de formulario destinado a ingresar o editar montos de dinero debe utilizar de manera obligatoria el componente canónico `ui/MontoInput`. Los campos numéricos dedicados a cuotas, porcentajes, plazos o tasas de cambio conservan inputs numéricos estándar.

---

### Variante Bottom Sheet (`variant="sheet"`)
El componente `Modal` soporta la prop `variant?: 'dialog' | 'sheet'` (por defecto `'dialog'`).
- En modo `'sheet'`, el modal se ancla al fondo de la pantalla en todas las resoluciones, adopta bordes redondeados superiores (`border-radius: var(--modal-radius) var(--modal-radius) 0 0`), ancho completo responsivo hasta un máximo canónico y padding inferior del pie gobernado por `--modal-footer-pad-bottom` (`max(24px, calc(env(safe-area-inset-bottom, 0px) + 16px))` en móvil y `var(--space-xl)` en escritorio).
- Todos los diálogos, modales de error y sheets (incluyendo `MobileMoreSheet` y `ModalErrorBoundary`) componen sobre esta base unificada.
- El overlay se apila rigurosamente en `z-index: var(--z-modal)`.
- Indicador de pasos: se gestiona exclusivamente a través de la prop `stepDots={{ total, current }}` del Modal base.

## 8. Reglas de Contención y Entorno

- **Caja Confinada:** Ningún elemento interactivo puede generar desbordes laterales o barras de scroll involuntarias.
- **Política de Márgenes Negativos (Regla R03):** Queda terminantemente prohibido el uso arbitrario de márgenes negativos. Un margen negativo es VÁLIDO únicamente si responde a uno de los cuatro patrones documentados de diseño:
  1. *Solapamiento intencional:* Efecto físico de cartas o tarjetas apiladas (ejemplo: pila interactiva de tarjetas en billeteras).
  2. *Sangrado a los bordes (full-bleed):* Extensión intencional de un elemento hacia los extremos dentro de un contenedor con padding perimetral (ejemplo: carruseles dentro de modales).
  3. *Alineación óptica o colapso de borde:* Ajuste sub-píxel de 1 a 2 px para microalineación visual.
  4. *Compensación de padding de sombra de selección en carrusel:* Compensa el padding vertical necesario para alojar la sombra de selección y elevación sin alterar la altura visible del carrusel ni la distancia a sus etiquetas/elementos adyacentes (`/* r03-ok: compensa el padding que aloja la sombra de selección para que el carrusel mida lo mismo que sus cards */`).
  Cada margen negativo válido debe contar obligatoriamente en la línea inmediatamente anterior con un comentario estructurado:
  `/* r03-ok: <motivo concreto en español, mínimo 15 caracteres, redactado analizando el componente> */`.
  Cualquier margen negativo sin esta anotación es computado como violación estricta por el auditor (R03).
- **Focos Seguros:** Todo `focus-visible` en ítems de grilla o dentro de contenedores scrolleables con `overflow: hidden` debe usar `outline-offset: -2px` hacia adentro para evitar cortes por teclado (`SearchModal`, `CategoriaSelector`). En cards compuestas con `<MontoInput>` interno (`DebitoEnDolares`), el anillo `var(--focus-ring)` se aplica en el contenedor externo (`:focus-within`) anulando la sombra interna.
- **Aire en Scrollers Horizontales (`R41.2`):** Queda prohibido combinar `overflow-x: auto | scroll | hidden` con `overflow-y: visible` en el mismo bloque CSS (trampa CSS Overflow L3 que fuerza `overflow-y: auto`). Todo scroller horizontal (`overflow-x: auto | scroll`) fuera de tablas (`*table*`) y `[data-modal-carousel]` debe declarar `padding-inline >= 6px` y `scroll-padding-inline` explícito (salvo comentario documentado `/* scroll-pad-ok: <motivo >= 15 chars> */`) para alojar sombras, foco y zona táctil del primer y último ítem.
- **Prohibición de `flex + ellipsis` (`R41.1`):** Queda terminantemente prohibido combinar `display: flex` o `display: inline-flex` con `text-overflow: ellipsis` en el mismo bloque CSS (corte abrupto sin `…`). El truncamiento se aplica siempre al nodo de texto interno (`display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;` con atributo `title`).
- **Portales en Popovers y Desplegables (`R41.3`):** Queda prohibido renderizar popovers, dropdowns o menús `position: absolute` dentro de un ancestro del mismo módulo con `overflow: hidden | clip | auto | scroll` o `contain: paint | strict | content`. Todo componente UI con `.panel` o `.popover` en `position: fixed` (`SelectInput`, `DateInput`, `TimeInput`, `ColorPicker`, `PhoneCountrySelect`) debe montar vía `createPortal(..., document.body)`, usar `z-index: var(--z-popover-top)` y acotar sus coordenadas al viewport (`Math.max(8, ...)`).
- **Íconos SVG Animados y Avatares Canónicos (`R41.4`):** Todos los íconos de `src/components/ui/icons/animated/*.tsx` deben declarar `overflow="visible"` / `overflow: 'visible'` (para no recortar trazos animados contra el `viewBox`) y `flexShrink: 0` (vía `buildIconSvgStyle` en `core/use-parent-hover.ts`). `SubcategoriaIcon`, `CategoriaIcon`, `TransferenciaDualAvatar` y todas las ramas de `MovimientoAvatar` deben conservar `flex-shrink: 0` para no aplastarse en filas flex estrechas (`320px`/`375px`).
- **Alturas y Anchos Flexibles (320px–2560px):** Las cajas de input/calendario con `overflow: hidden` usan `min-height` en lugar de `height` fijo para absorber el escalado raíz en `1920px`/`2560px`, y los contenedores anchos usan `width: min(Npx, 100%)`.
- **Controles Automáticos Anti-Recorte (`R21`, `R41` y `contencionRecortes.test.ts`):** `R21` evalúa `overflow` y `contain: paint | strict | content` cruzando también clases planas de CSS Modules vía AST TSX; `R41` (`R41.1`–`R41.4`, línea base `0`) y `src/styles/contencionRecortes.test.ts` bloquean regresiones en `npm run lint`, `npm test` y `pre-push`.
- **Política de Borrado por Terminal:** Queda terminantemente prohibido borrar archivos desde la terminal o scripts salvo autorización explícita de Sebastián en el prompt del paso, cumpliendo rigurosamente las 4 pruebas de orfandad (sin imports estáticos/dinámicos, sin referencias en configs/json, sin menciones en código y tsc idéntico antes/después).

---

## 9. Animaciones y Física de Movimiento

- **Curvas Easing Funcionales:** Prohibido el uso de curvas con rebote elástico (`cubic-bezier` con $y_1$ o $y_2 > 1$).
- **Selectores Sin Transform:** Las píldoras de selección no deben aplicar `scale()` o `translateY()` al cambiar de estado; la profundidad se comunica con elevación (`--elevation-pill`), peso de fuente y luminancia.
- **Accesibilidad Motriz:** Toda transición debe anularse bajo `@media (prefers-reduced-motion: reduce)`.

---

## 10. Lo Terminantemente Prohibido

1. ❌ Usar `z-index` con literales $\ge 100$ o negativos fuera de `var(--z-*)` (los valores 0 a 99 son válidos exclusivamente para orden local dentro de un componente).
2. ❌ Usar `border-radius: 24px` (el radio estándar es `--radius-modal: 20px` o `--radius-control: 12px`).
3. ❌ Márgenes negativos en cualquier propiedad `margin` sin comentario `/* r03-ok: ... */` que documente su patrón legítimo.
4. ❌ Sombras hardcodeadas fuera de `var(--elevation-*)` / `var(--focus-ring)`, `text-shadow` distinto de `none`, `filter: drop-shadow(...)` literal fuera de `var(--drop-shadow-*)`, o clases Tailwind de sombra no tokenizadas (controlado por R04 y `npm run audit:elevation`).
5. ❌ Sombras con `!important`.
6. ❌ Curvas `cubic-bezier` con valores de aceleración $> 1.0$.
7. ❌ Líneas divisorias (`border-top`) en selectores de clase `footer`.
8. ❌ Valores de `gap` en px que no pertenezcan a la escala `{0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48}`.
9. ❌ `overflow-x: hidden !important`.
10. ❌ Nuevos componentes modales en TSX que no compongan sobre `ui/Modal`.
11. ❌ Nuevas implementaciones ad-hoc de barras segmentadas fuera de `SegmentedControl`.
12. ❌ Definiciones duplicadas de `.stepDots` en CSS (R13 = 1: únicamente en `Modal.module.css`).
13. ❌ Espaciados no canónicos en CSS de modales/hojas (R20): prohibido margin-top/bottom o gap fuera de 8px, 16px o 24px, o sin usar tokens `var(--modal-*)`.
14. ❌ Contenedores con overflow que recorta sin padding suficiente para contener sombras o levantamientos (R21).
15. ❌ Modales con elementos de formulario que no implementen `[data-modal-block]` (R22).
16. ❌ Elementos `<select>` nativos de HTML en módulos de la app (`pages/app/**`) (R34 = 0). Todo dropdown o selector de opciones debe utilizar `SelectInput` (`@/components/ui/SelectInput`) o superficies de selección unificadas.
17. ❌ Márgenes perimetrales redundantes en raíces de páginas/módulos (`pages/app/**`) (R35 = 0): prohibido declarar `padding-inline` propio, `max-width` artificial centrado con `margin: 0 auto`, o `padding-bottom` que duplique el despeje de la barra de navegación móvil gestionado por `AppLayout`.
18. ❌ Textos o etiquetas visibles al usuario con siglas "ARS" o "USD" (R36 = 0). La interfaz debe presentar exclusivamente "Pesos" (en vez de "ARS") y "Dólares" (en vez de "USD"), formateando billeteras con `formatMoneda(moneda)` y montos con `formatMonto(monto, moneda)`.
19. ❌ Agregar `!important` fuera de casos indispensables de navegador/accesibilidad (anti-zoom iOS 16px, `prefers-reduced-motion`, overrides de terceros; regla `R10 = 24`, blindada por archivo únicamente en `sileo.css`, `index.css`, `GoogleLoginButton.module.css` y `AnimacionPreviewPage.module.css`). Todo conflicto propio de estilos se resuelve con orden de cascada o especificidad.
20. ❌ Botones icon-only con `border-radius` distinto de `50%`/`9999px` o botones de acción estándar con `border` distinto de `none`/`0` fuera de `Button.module.css` (`.outline`) y controles especializados (`R39 = 0`).
21. ❌ Elementos `<button>` nativos sin atributo `type` explícito (`"button"`, `"submit"` o `"reset"`) en `src/**/*.tsx` (`R40 = 0`), o botones icon-only / `<IconButton>` sin `aria-label`/`aria-labelledby` (`AC.10`).
22. ❌ Combinar `display: flex|inline-flex` con `text-overflow: ellipsis` (`R41.1`), combinar `overflow-x: auto|scroll|hidden` con `overflow-y: visible` u omitir `padding-inline >= 6px` + `scroll-padding-inline` en scrollers horizontales no-tabla (`R41.2`), montar popovers `position: absolute` dentro de ancestros con `overflow` o paneles `position: fixed` en `components/ui` sin `createPortal` y `z-index: var(--z-popover-top)` (`R41.3`), u omitir `overflow="visible"` / `flex-shrink: 0` en íconos SVG animados y avatares canónicos (`R41.4`) (`R41 = 0`).
23. ❌ Declarar bloques CSS con `[data-theme="dark"]` sin emparejar `.dark` (o viceversa) (`R42.1`), o usar colores UI literales (`#hex`, `rgb()`/`rgba()` numéricos, `hsl()`/`hsla()`, `white`/`black`) o clases Tailwind de color hardcodeadas (`bg-white`, `text-white`, `text-gray-*`, `bg-emerald-*`, etc.) fuera de tokens semánticos (`R42.2`) (`R42 = 0`).

---

## 11. Comandos de Verificación Previos al Commit

Antes de registrar cualquier cambio en el repositorio, deben ejecutarse:

```bash
# 1. Chequeo de sintaxis, reglas de diseño y elevación (eslint + audit:rules + audit:elevation)
npm run lint

# 2. Auditoría estricta de reglas de diseño contra la línea base
npm run audit:rules

# 3. Auditoría estricta de sombras y elevación (0 hallazgos; exit code 1 ante cualquier literal)
npm run audit:elevation

# 4. Compilación completa de producción (Vite + TypeScript)
npm run build
```

### Candado antes de subir cambios
Al correr `npm install` o `npm run dev` se instala un control (`scripts/install-hooks.mjs`) que corre `npm run audit:rules`, `npm run audit:elevation` y `npm run audit:modales` en cada `git push` y lo corta si se rompen las reglas.
El CI de GitHub repite este mismo control en cada integración remota.
La línea base solo se baja con node scripts/audit-design-rules.mjs --update-baseline, nunca a mano.
Si el control corta el push, hay que corregir las reglas señaladas antes de reintentar.
No se usa --no-verify bajo ninguna circunstancia para eludir la verificación de diseño.
El objetivo del candado es asegurar que los cambios de todos los colaboradores respeten el diseño unificado de forma automática.

---

## 12. Sistema Responsive

> Guía operativa completa (qué se toca cuando se pide un cambio "para mobile", "para tablet" o "para escritorio", valores fluidos, checklist): `RESPONSIVE.md`. Si algo de esta sección la contradice, manda `RESPONSIVE.md`.

### Puntos de Corte Oficiales (FS2B)
La arquitectura responsive de Argentum usa tres rangos oficiales, idénticos en CSS y JS, escritos con sintaxis clásica `min-width` / `max-width` (compatible con navegadores viejos; **PROHIBIDA** la sintaxis de rango tipo `width < 768px` o `768px <= width`) y sin solapamientos en 768px ni 1024px (nada de `max-width: 768px` junto a `min-width: 768px` ni `max-width: 1024px` junto a `min-width: 1024px`):

| Rango de Ancho | Clasificación | Consulta CSS / JS | Notas |
| :--- | :--- | :--- | :--- |
| `< 768px` (hasta `767,98px`) | Celular | CSS `@media (max-width: 767.98px)`; JS `matchMedia('(max-width: 767.98px)')` | Anchos de referencia: `360`, `375`, `393`, `412` y `440` px; bottom sheets activos |
| `768px - 1023,98px` | Tablet | `@media (min-width: 768px) and (max-width: 1023.98px)` | Modales flotantes centrados |
| `>= 1024px` | Escritorio | `@media (min-width: 1024px)` | Layout de escritorio completo |

- **Escala de pantallas grandes:** `min-width: 1440px`, `1920px` y `2560px` se permiten **solo** en `src/styles/tokens.css` para el factor `--screen-scale` (`1`, `1.1`, `1.2`), el ancho máximo centrado `--content-max-w` (`1440px` / `1600px` / `1760px`) y el escalado raíz en `html` en porcentaje (`104.6875%` desde `1920px`, `109.375%` desde `2560px`, sin pisada en `src/index.css`).
- **Retiro total de Tailwind CSS (`T-A7`, cierre Bloque 1):** se retiraron `tailwindcss`, `autoprefixer`, `tailwind.config.js`, `postcss.config.js` y cualquier `@import "tailwindcss/..."`; quedan prohibidos todos los prefijos responsive de Tailwind en `src/**/*.tsx`.
- **Bloques `@media` consolidados (`R8`) y cascada global:** cada archivo `.css` físico contiene como máximo un bloque `@media` por condición normalizada, siempre después de las reglas base (`cascadaMedia.test.ts` sigue `@import "./styles/*.css"` en `src/index.css` y cubre descendientes/modificadores base posteriores en todos los cortes oficiales `767.98`, `768`, `1023.98`, `1024`, `1920` y `2560`).
- **Prácticas responsive 2026 (`responsive2026.test.ts`):** `html, body` en `@media (max-width: 767.98px)` usa `overflow-x: clip` (preserva `position: sticky`), cero `font-size: clamp(...)` sin `rem` en término preferido fuera de `BalanceCard.module.css` (WCAG 1.4.4), cero `flex-direction: *-reverse` sobre contenedores con botones interactivos (WCAG 2.4.3), cero `vh` sin prefijo ni `100vw`, y `R10 = 24` blindado por archivo.
- **Foco accesible válido (`AC.9`):** `--focus-ring` es un valor de `box-shadow` y **nunca** debe usarse como color dentro de `outline` (usar `outline: 2px solid var(--primary); outline-offset: 2px;` o `box-shadow: var(--focus-ring);`), y se prohíbe el selector duplicado `:focus-visible:focus-visible`.
- **Legado en cero:** `src/styles/puntosDeCorte.test.ts` fija `LEGADO = {}` y `TOPE_LEGADO = 0`.
- **Lectura de ancho en JS y cero dobles montajes:** El ancho en JS se lee solo con `useViewport` (`src/hooks/useViewport.ts`), que también reemplaza los dobles montajes ocultos por CSS (`display: none` en `@media`); prohibido `window.innerWidth` para decidir celular/tablet/escritorio y `matchMedia` de ancho fuera del hook.
- **Montos que no entran:** `MontoFit` (`src/components/ui/MontoFit`) muestra completo o corto (`formatMontoCorto`), nunca `'…'` ni achicando la letra. `PageSummaryBar`: todo ítem con monto lleva `valorCorto`.
- **Gráficos de barras (Presupuestos y Metas):** columna mínima 86px; asoma media barra si no entran todas; nombre hasta 2 renglones.

### Reglas Normativas Responsive y Defaults
1. **Contención de la Cápsula (`SegmentedControl`):** La cápsula nunca corta texto con ellipsis (`text-overflow`) ni oculta contenido (`overflow: hidden`). Si el contenedor no tiene espacio suficiente, el track pasa fluidamente a la siguiente fila (`flex-wrap: wrap`).
2. **Propiedad `fullWidth`:** El modificador `fullWidth` solo se permite dentro de modales o en selectores que se ocultan en escritorio (`MOBILE-ONLY`). Los grupos de nivel página en escritorio no deben llevar `fullWidth`.
3. **Anchos Centralizados de Modales y Bottom Sheets:** Todos los modales y bottom sheets derivan sus medidas exclusivamente de las clases base del componente `Modal` (`.sm`, `.md`, `.lg`, `.xl`) y variables asociadas (`--modal-w-sm`, `--modal-w-md`, `--modal-w-md-wide`, `--modal-w-lg`, `--modal-w-xl`). Si un modal requiere un ancho específico, declara localmente `--modal-w: var(--modal-w-md-wide);` sin duplicar bloques de `@media` ni pisar con `!important`.
4. **Prohibición de Anchos Rígidos con `!important`:** Queda terminantemente prohibido declarar `width` o `max-width` fijos de 300px o más con `!important` en archivos CSS (custodiado por regla R17).
5. **Áreas Seguras Móviles (Safe Area):** Todo pie de modal o bottom sheet debe usar `padding-bottom: var(--modal-footer-pad-bottom)`. En celular (`< 768px`), `--modal-footer-pad-bottom` vale `max(24px, calc(env(safe-area-inset-bottom, 0px) + 16px))`: se suman `16px` al área segura del sistema (con mínimo de `24px`) porque el área segura solo cubre la barra de inicio, mientras que vidrios templados con marco, fundas y el alcance del pulgar vuelven el borde inferior la zona menos precisa del toque. En tablet y escritorio (`>= 768px`) vale `var(--space-xl)` (`20px`). El padding inferior del cuerpo scrolleable permanece en `var(--modal-footer-gap)` (`24px`).
6. **Defaults de diseño responsive:** piso de fuente `11px`; zona táctil mínima `44px` con área invisible (`::before`) sin agrandar el botón visible (el selector cápsula `sm` sigue en `28px` visibles); grillas a 1 columna en celular; tablas con `overflow-x: auto` en su contenedor; `white-space: nowrap` sin ellipsis se resuelve caso por caso (dejar partir, ellipsis con `title`, o apilar).

### Matriz de Prueba
Toda verificación o certificación responsive debe comprobar el correcto renderizado en la siguiente matriz de resoluciones y condiciones:
- **Anchos:** 360px, 375px, 393px, 412px, 440px, 768px, 1023px, 1024px, 1280px, 1440px, 1920px y 2560px.
- **Temas:** Modo Claro y Modo Oscuro.
- **Orientación:** Vertical y Horizontal en dispositivos móviles.

---

## 13. Estado de Migración de Pantallas

| Pantalla / Módulo | Estado | Tanda Planificada |
| :--- | :--- | :--- |
| Filtros de Transacciones y Transferencias | Hecho (tanda 2) | Tanda 2 |
| Modal base (ui/Modal) | Hecho (tanda 3a) | Tanda 3a |
| Selectores de TransaccionModal y TransferenciaModal | Hecho (tanda 3b) | Tanda 3b |
| Selectores de Metas, Presupuestos, Pagar resumen y Suscripción | Hecho | Tanda 3c |
| Altura adaptativa: TransaccionModal | Hecho | Tanda 3d |
| Carruseles de billeteras y tarjetas (6 copias) | Hecho | Tanda 3e |
| Espaciado modales: Transacciones y Transferencias | Hecho | Tanda 3f |
| Espaciado modales: resto | Hecho | Tanda 3g |
| Pestañas, filtros y grupos de opciones (Transacciones, Billeteras, Metas, Presupuestos, filtros, Cuotas, Explicativo, Presupuesto, Herramientas) | Hecho | Tanda 3h |
| Bottom sheets de filtros | Hecho | Tanda 3i |
| Tamaños de modal y bottom sheet centralizados | Hecho | Tanda 3i |
| Pestañas y selectores pendientes (Perfil: animación hover en íconos; Administración: AdminPage, AnimacionPreviewPage, MonitorWppPanel; Dashboard: switch $/%; PresupuestoModal: presets multiselección; PagarResumenModal: quickChips; tarjetas de elección: onboarding, CicloFinancieroSelector, StepMoneda, SuscripcionModal catálogo; BalanceCard: botones de moneda) | Pendiente | Tandas siguientes |
| Espaciado modales: saltadas (SuscripcionModal, ProyeccionModal) | Pendiente | Estructura |
| Altura adaptativa: resto de modales | Hecho | Tanda 3l |
| Transacciones | Completado | fase_responsive_front_total |
| Transferencias | Completado | fase_responsive_front_total |
| Tarjetas | Completado | fase_responsive_front_total |
| Metas | Completado | fase_responsive_front_total |
| Presupuestos | Completado | fase_responsive_front_total |
| Billeteras | Completado | fase_responsive_front_total |
| Suscripciones | Completado | fase_responsive_front_total |
| Lo que se repite | Completado | fase_responsive_front_total |
| Análisis | Completado | fase_responsive_front_total |
| Dashboard | Completado | fase_responsive_front_total |
| Perfil | Completado | fase_responsive_front_total |
| Herramientas / Admin | Completado | Rediseñado en fase_j3b_panel_admin y unificado en fase_responsive_front_total |

---

## 14. Referencias y Fuentes Normativas

- **Scottish Government Design System — Form Spacing:**  
  https://designsystem.gov.scot/guidance/forms/form-spacing
- **Hennepin County Design System — Spacing and Sizing in Forms:**  
  https://hennepincounty.gov/design-system/patterns/forms/spacing-sizing
- **Phoenix Group — Compound Design System Forms Spacing:**  
  https://compound.thephoenixgroup.com
- **Liferay Lexicon — Forms Design Pattern:**  
  https://liferay.design/lexicon/core-components/forms
- **IBM Carbon Design System — Form Style:**  
  https://carbondesignsystem.com/components/form/style
- **Ontario Design System — Spacing:**  
  https://designsystem.ontario.ca
- **Nielsen Norman Group — Web Form Design Best Practices:**  
  https://nngroup.com/articles/web-form-design
- **Queensland Government Design System — Spacing System:**  
  https://designsystem.qld.gov.au/styles/spacing
- **Dylan Tarre — Z-Index Scale Architecture:**  
  https://skills.cat/skills/dylantarre/design-system-skills/z-index-scale
- **W3C CSSWG — Clip Path & Shadow Containment Issue #9107:**  
  https://github.com/w3c/csswg-drafts/issues/9107
- **W3C WCAG 2.2 — Understanding Target Size (Enhanced) Success Criterion 2.5.5:**  
  https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html

---

## 15. Sistema Canónico de Controles Base, Foco y Movimiento (Fase fv3n)

### 15.1 Tokens de Control de Entrada y Botones
Todos los controles estándar del sistema (`Input`, `Field`, `SelectInput`, `DateInput`, `TimeInput`, `PhoneCountrySelect`, `ColorPicker` y `Button`) derivan obligatoriamente de la escala centralizada en `tokens.css`:

| Token | Valor | Propósito |
| :--- | :--- | :--- |
| `--control-h` | `44px` | Altura estándar de todos los controles de entrada y botones interactivos. Satisface WCAG 2.5.5. |
| `--control-h-sm` | `36px` | Altura compacta exclusiva para controles o botones secundarios acotados. |
| `--control-radius` | `12px` | Radio de curvatura unificado para todos los controles del sistema (alineado con `Button`). |
| `--control-pad-x` | `14px` | Relleno horizontal uniforme en controles de texto y selectores. |
| `--control-font` | `15px` | Tamaño tipográfico en controles para pantallas de escritorio. |
| `--control-font-mobile` | `16px` | Tamaño tipográfico normativo en controles editables (`input`, `select`, `textarea`) en pantallas `< 768px` (`<= 767.98px`) para prevenir zoom automático indeseado en Safari iOS. |
| `--control-disabled-opacity` | `0.5` | Opacidad estándar para controles en estado deshabilitado (`:disabled` / `aria-disabled="true"`). |
| `--focus-ring` | `0 0 0 3px color-mix(in srgb, var(--primary) 35%, transparent)` | Indicador de foco por teclado de alta visibilidad (contraste `>= 3:1` sobre superficies del sistema). |
| `--modal-footer-btn-gap` | `12px` | Separación estándar oficial entre botones de acción en el pie de modales y hojas. |

#### Tabla de Controles del Sistema (Valores Resueltos)

| Control | Alto | Radio | Padding-X | Font Desktop | Font Mobile (< 768px) | Opacidad Deshabilitado | Foco Visible | Dentro del Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `ui/Input` | `44px` | `12px` | `14px` | `15px` | `16px` | `0.5` | `var(--focus-ring)` | SÍ |
| `ui/Field` | `44px` | `12px` | `14px` | `15px` | `16px` | `0.5` | `var(--focus-ring)` | SÍ |
| `ui/SelectInput` | `44px` | `12px` | `14px` | `15px` | `16px` | `0.5` | `var(--focus-ring)` | SÍ |
| `ui/DateInput` | `44px` | `12px` | `14px` | `15px` | `16px` | `0.5` | `var(--focus-ring)` | SÍ |
| `ui/TimeInput` | `44px` | `12px` | `14px` | `15px` | `16px` | `0.5` | `var(--focus-ring)` | SÍ |
| `ui/PhoneCountrySelect` | `44px` | `12px` | `14px` | `15px` | `16px` | `0.5` | `var(--focus-ring)` | SÍ |
| `ui/ColorPicker` | `44px` | `12px` | `14px` | `15px` | `16px` | `0.5` | `var(--focus-ring)` | SÍ |
| `ui/Button` | `44px` (`36px` sm) | `12px` | `16px` (`14px` sm) | `15px` | `15px` | `0.5` | `var(--focus-ring)` | SÍ |
| `ui/MontoInput (Hero)` | auto | `16px` | `16px` | `36px` | `36px` | `0.5` | `var(--focus-ring)` en contenedor | DESVÍO IDENTIDAD |
| `ui/MontoInput (Compact)` | auto | `12px` | `14px` | `36px` | `36px` | `0.5` | `var(--focus-ring)` en contenedor | DESVÍO IDENTIDAD |
| `ui/MontoInput (Outlined)` | `44px` | `12px` | `14px` | `15px` (prefijo `16px`) | `16px` | `0.5` | `var(--focus-ring)` en contenedor | SÍ |
| `ui/MontoInput (Compact+Outlined)` | `44px` | `12px` | `14px` | `15px` (prefijo `16px`) | `16px` | `0.5` | `var(--focus-ring)` en contenedor | SÍ |

### 15.2 Foco Accesible por Selector Base (Regla R28)
Todo selector interactivo en todo el alcance que aplique `outline: none` o `outline: 0` debe contar obligatoriamente en el mismo selector base con una regla `:focus`, `:focus-visible` o `:focus-within` que declare un indicador visual perceptible (`box-shadow: var(--focus-ring);`, borde perimetral en `var(--primary)` o `outline` visible). Se prohíbe silenciar el foco por teclado sin proporcionar retorno físico equivalente (R28 = 0).

### 15.3 Transiciones y Accesibilidad de Movimiento (Reglas R29 y R30)
- **Prohibición de `transition: all` (R29):** Queda terminantemente prohibido el uso de `transition: all` en componentes base, páginas, dominio y administración. Cada regla debe explicitar exactamente las propiedades transicionadas (`transform`, `opacity`, `background-color`, `border-color`, `box-shadow`, `color`, `filter`). R29 = 0.
- **Tokens de Movimiento Físico:**
  - `--motion-fast`: `150ms` (interacciones inmediatas, feedback táctil).
  - `--motion-base`: `220ms` (transiciones de estado y elevación).
  - `--ease-out`: `cubic-bezier(0.16, 1, 0.3, 1)` (curva física canónica de desaceleración sin rebote).
- **Cobertura Obligatoria de Reduced-Motion por Selector Base (R30):** Toda animación (`@keyframes` / `animation`) o transición CSS en todo el alcance debe incluir cobertura explícita bajo `@media (prefers-reduced-motion: reduce)` en el mismo selector base (`transition: none; animation: none;`), preservando en loaders e indicadores de carga un ritmo atenuado sin inducir fatiga visual. R30 = 0.

### 15.4 Prevención de Hover Pegado en Pantallas Táctiles (Regla R31)
Todo efecto de interacción `:hover` que induzca movimiento o cambio dimensional (`transform`, `translate`, `scale`) en componentes o páginas del alcance debe estar estrictamente confinado dentro de `@media (hover: hover) and (pointer: fine)`. Esto previene que los elementos queden permanentemente elevados o distorsionados tras una pulsación táctil en dispositivos móviles o tabletas (R31 = 0). Las mutaciones cromáticas neutrales (`background-color`, `color`, `box-shadow`) pueden residir fuera de dicha media query para feedback inmediato.

### 15.5 Prevención de Auto-Zoom en Safari iOS (Regla R32)
Todo control de entrada real (`<input>`, `<select>`, `<textarea>`) en pantallas `< 768px` (`<= 767.98px`) debe resolver su tamaño de fuente a un mínimo normativo de `16px` (mediante `--control-font-mobile: 16px` o la regla defensiva de `index.css`). Queda prohibido el uso de tamaños inferiores a 16px en campos interactivos en vista móvil, eliminando el zoom forzado de viewport de iOS (R32 = 0).

### 15.6 Separación Unificada en Botoneras de Pie de Modal (Regla R33)
Toda fila o contenedor directo de botones de acción en el pie de un modal (`ModalFooter` o prop `footer`) debe usar obligatoriamente `gap: var(--modal-footer-btn-gap)` (12px). Se prohíbe el uso de separaciones divergentes (6px, 8px, literales sueltos) en pies de diálogo o wizard (R33 = 0).

### 15.7 Cobertura Universal y Cierre del Rediseño (Fase fv3p)
El rediseño visual por capas ha concluido exitosamente cubriendo el 100% de `src/`:
- **Capas previas completadas:** fv3m a fv3m5 (unificación canónica de modales y hojas), fv3n (unificación de controles base `src/components/ui/` y estructura `src/components/layout/`), fv3o (pantallas `src/pages/app/`, `src/pages/auth/`, onboarding, dominio y hojas globales).
- **Cierre en fv3p:** Extensión de reglas R28 a R33 a la administración interna (`src/pages/admin/**` y `src/pages/AdminPage.module.css`), corrección de regresión en `MontoInput` compact (36px restaurado), neutralización de conflictos en `data-modal-field` con filas, ajuste de transiciones con propiedades faltantes, normalización de EOL y actualización del baseline.
- **Excepciones Permanentes:**
  - `ui/SegmentedControl.*`: componente primitivo canónico intocable.
  - `src/components/dashboard/BalanceCard/*`: componente con excepción de diseño consolidada (selector `.currencyToggle` conserva diseño original).

### 15.8 Regla Normativa para data-modal-field en Filas Flex (D1-B)
El atributo `data-modal-field` inyecta desde `Modal.module.css` la regla `:global([data-modal-field]) { display: flex; flex-direction: column; width: 100%; gap: var(--modal-label-gap); }` con especificidad `0,1,0`. Cuando un control o grupo de controles requiera internamente disposición en fila horizontal (`display: flex; flex-direction: row;`), su clase CSS debe declararse explícitamente como selector compuesto:
```css
.miFila,
.miFila[data-modal-field] {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8px;
  width: auto;
}
```
La especificidad `0,2,0` garantiza que la fila flex prevalezca de forma determinista sobre la cascada del modal independientemente del orden de importación de módulos CSS.

### 15.9 Sistema de Equivalencia Estricta (Script Claude 12_equivalencia.mjs)
Para certificar cero regresiones visuales accidentales, los cambios de cascada y especificidad se auditan con el verificador de PostCSS de Claude:
- Evaluación exhaustiva en 40 entornos: 10 viewports (320x568 a 1440x900, incluyendo 844x390 y 390x844) x 2 perfiles de interacción (escritorio `hover: hover` / táctil `hover: none`) x 2 temas (claro / oscuro).
- Resolución estricta de cascada modular (`!important` > especificidad > orden de aparición), resolviendo `var()` a partir de `tokens.css` y `rem` a `px`.
- Límites documentados del análisis estático: no modela DOM en tiempo de ejecución, cascada cruzada entre archivos distintos ni estilos inline de TSX. Todo cambio no cubierto por tokens ni neutralización táctil documentada se clasifica estrictamente en fichas de control.

### 15.10 Pendientes de Decisión para Validación Visual de Sebastián
1. **BalanceCard y SegmentedControl:** Conservan transiciones y selectores internos sin alterar.
2. **Selectores Heredados (R12):** 17 definiciones de selectores de tabs/pills/toggles propios listadas para eventual migración tras validación en capturas reales.
3. **Controles Propios de Administración:** La administración conserva sus dimensiones internas funcionales (altos, radios y paddings propios) sin unificación forzada a escala de app.
4. **Declaraciones `!important` en Administración:** 0 declaraciones restantes tras el rediseño de `fase_j3b_panel_admin`.
5. **Desbordes Estáticos (B8):** Fondos ambientales decorativos de ancho amplio y contenedores de página con ancho natural gobernado por `AppLayout`.

### 15.11 Selector de Rueda Unificado (`<WheelPicker>`) y Respuesta Háptica (`src/utils/haptics.ts`)
- **Primitiva única obligatoria:** Todo selector de rueda del producto (`DateInput`, `TimeInput`, `CicloFinancieroSelector` y cualquier rueda futura) debe usar obligatoriamente `<WheelPicker>` (`src/components/ui/WheelPicker`, re-exportado desde `@/components/ui`). Queda prohibido importar librerías externas de rueda (`@ncdai/react-wheel-picker`) o reimplementar ruedas locales.
- **Geometría, interacción y accesibilidad:** Scroll nativo vertical con `scroll-snap-type: y mandatory`, `overscroll-behavior-y: contain` y `touch-action: pan-y`; filas fijas de `44px` (`220px` en 5 filas, `132px` en 3 filas); arrastre por puntero exclusivo para `pointerType === 'mouse'` (sin interferir con inercia táctil ni `pointercancel`); roles ARIA `listbox`/`option` con `aria-activedescendant`, teclado completo (`ArrowUp`/`ArrowDown`/`PageUp`/`PageDown`/`Home`/`End`, `ArrowLeft`/`ArrowRight` entre columnas y typeahead `500ms`), foco visible (`outline: 2px solid var(--primary)`) y respeto estricto a `prefers-reduced-motion`.
- **Indicador central y tema oscuro:** Banda central sin bordes perimetrales (`border: none`, `border-radius: 10px`, `box-shadow: var(--elevation-xs)`), gobernada por `--wheel-highlight-bg` (default `var(--surface-alt)`; en popovers oscuros con fondo `--surface-3`, se define `--wheel-highlight-bg: var(--surface-active)` con paridad dual `[data-theme="dark"]` y `.dark`).
- **Háptica centralizada (`src/utils/haptics.ts`):** Toda vibración táctil pasa por `triggerHaptic(durationMs = 8)` o `triggerWheelTick()` (tick de `8ms` en vivo al cruzar cada ítem, con throttle mínimo de `20ms` y guarda segura en `try/catch` para entornos sin soporte).

---

## 16. Barras del Sistema Móvil, Safe Areas y PWA (Nov 2026)

### 16.1 Arquitectura y Mecanismo Técnico
Para que la barra de notificaciones superior (reloj, batería, notch/Dynamic Island) y la barra inferior/direcciones en iOS (Safari y PWA standalone) y Android (Chrome y PWA standalone) coincidan **exactamente al píxel y sin desfasaje temporal** con el fondo activo tanto en modo claro como en modo oscuro:

1. **Pre-render sin flash (`index.html` + `public/manifest.json`):**
   - `index.html` ejecuta un script inline sincrónico en `<head>` antes del primer pintado: resuelve el tema guardado (`localStorage`), asigna `data-theme="dark"` / `.dark` y fija la variable CSS `--system-bar-bg` al tono inicial del loader (`#FAF7F2` en claro, `#060B14` en oscuro).
   - `<meta id="meta-apple-status-bar" name="apple-mobile-web-app-status-bar-style" content="default" />` **debe permanecer siempre en `'default'`** (prohibido `black-translucent`). Así iOS toma el color real de `<meta name="theme-color">` y ajusta automáticamente los íconos de estado (negros sobre claro, blancos sobre oscuro).
   - `public/manifest.json` declara `"display": "standalone"`, `"background_color": "#FAF7F2"`, `"theme_color": "#FAF7F2"`.
   - *(Nota técnica iOS PWA):* si una PWA instalada en pantalla de inicio fue agregada antes de una actualización de `theme-color`, iOS puede conservar en caché el primer lanzamiento hasta completar el ciclo o reinstalar el acceso directo en Home Screen.

2. **Raíz del documento (`src/index.css`):**
   - `html` y `body` aplican `background-color: var(--system-bar-bg, var(--page));`, con `transition: color 0.2s ease;` en `html` (sin animar `background-color`). WebKit/Safari y Chromium muestrean estos nodos detrás de los márgenes y rebotes de scroll.

3. **Coordinación centralizada por pila LIFO (`src/utils/systemTheme.ts` + `src/context/ThemeProvider.tsx`):**
   - `ThemeProvider` invoca `syncSystemBarsForTheme(isDark)` ante cualquier cambio de tema.
   - Todo módulo que ocupa temporalmente el borde superior/inferior por encima del fondo `--page` llama a `registerSystemBarSurface(surface)` dentro de `useLayoutEffect` y retorna su función de limpieza (`useLayoutEffect(() => registerSystemBarSurface('...'), [])`).
   - `registerSystemBarSurface` administra una **pila LIFO**: si un hijo (`LunarLoading`) monta antes que un padre (`ThemeProvider`) o se superponen capas (`AtmosphericBackground` encima de `TermsPage`), siempre prevalece la superficie visible en la cima de la pila sin colisiones ni sobreescrituras al desmontar fuera de orden.
   - `updateSystemBars(color, isDark)` actualiza:
     - `--system-bar-bg`, `html.style.backgroundColor` y `body.style.backgroundColor`.
     - `root.style.colorScheme` y `<meta name="color-scheme">`.
     - Reemplaza el nodo `<meta id="meta-theme-color" name="theme-color">` en `<head>` (eliminando `<meta name="theme-color" media="...">` heredados) únicamente cuando cambia el hex, ya que Safari/WebKit frecuentemente ignora mutaciones `setAttribute('content')` in-place tras la carga inicial.

---

### 16.2 Tabla Canónica de Superficies (`SYSTEM_BAR_COLORS`)
Toda superficie de borde en la aplicación corresponde exclusivamente a una de las cuatro llaves definidas en [`SYSTEM_BAR_COLORS`](file:///c:/Users/sebas/OneDrive/Documentos/GitHub/argentum-frontend/src/utils/systemTheme.ts#L15-L20):

| Superficie (`SystemBarSurface`) | Token CSS Vinculado (`src/index.css`) | Light Hex | Dark Hex | Dónde aplica |
| :--- | :--- | :--- | :--- | :--- |
| `'app'` (default fallback) | `--page` | `#F5F4F0` | `#0B0F17` | Shell principal (`AppLayout.main`), pantallas `/app/*`, columna derecha/móvil de `AuthLayout` |
| `'loading'` | `--lunar-bg` | `#FAF7F2` | `#060B14` | `LunarLoading` / `AtmosphericLoading` fullscreen (`fullScreen={true}`), `AnimacionPreviewPage` |
| `'atmospheric'` | top/bottom de `AtmosphericBackground` + `--lunar-bg-deep` en oscuro | `#FAF4EC` | `#020408` | `AtmosphericBackground` montado en `OnboardingPage`, `CrearPasswordBloqueo`, `NotFoundPage`, `RootErrorBoundary`, `PageErrorBoundary`, preview `ambient` |
| `'surface'` | `--surface` | `#FFFFFF` | `#131924` | Pantallas independientes con cabecera `sticky`/`fixed` flush en `top: 0` usando `--surface` (ej. `TermsPage`) |
| `'authHero'` | `--auth-hero-bg` | `#0A1938` | `#060D1D` | Borde superior del hero nocturno de `AuthLayout` móvil |
| `'dashboardHero'` | `--dashboard-hero-bg` | `#0C1728` | `#08101E` | Hero inmersivo full-bleed de saldos en `DashboardPage` móvil (conmuta a `'app'` al scrollear fuera del hero) |

---

### 16.3 Reglas Críticas Anti-Desfasaje y Protección de Safe Areas
1. **Regla anti-lag en cambio de tema (sin wildcard global `*`):**
   - `src/index.css` **no** declara `transition: background-color` en `*` (eliminado en favor de la transición radial GPU vía View Transitions API en `ThemeProvider.tsx`, ver §26).
   - `updateSystemBars()` cambia `html`, `body` y `<meta name="theme-color">` de forma **instantánea (0ms)** al alternar el tema.
   - **OBLIGATORIO:** Todo contenedor raíz de página, overlay fullscreen, cabecera `sticky`/`fixed` en `top: 0` o bloque full-bleed con margen negativo que toque los bordes superior/inferior DEBE declarar un `transition:` explícito que excluya `background` y `background-color` (ejemplo: `transition: color 0.2s ease;` o `transition: border-color 0.2s ease, color 0.2s ease;`) e incluirse dentro de `@media (prefers-reduced-motion: reduce)` en el mismo archivo CSS (Regla **R30**).
   - **Prohibido** usar `transition: background ...` o `transition: background-color ...` en `.container`, `.main`, `.root`, `.pageRoot`, `.header`, `.footer`, `.topSafeBlend`, `.bottomSafeBlend`, `.topVignette`, `.bottomVignette` ni `.emptyState` fullscreen.
2. **Prohibido pisar `background-color` en gradientes de raíz:**
   - En superficies fullscreen con `radial-gradient` (como `AtmosphericBackground`), usar `background-image: radial-gradient(...)` junto a `background-color: #FAF4EC;` / `#020408;` — nunca el shorthand `background: radial-gradient(...)` que resetea `background-color` a `transparent`.
3. **Sellado sólido de Safe Areas (`env(safe-area-inset-*)`):**
   - Todas las viñetas y velos perimetrales (`.topSafeBlend`, `.bottomSafeBlend`, `.topVignette`, `.bottomVignette`) extienden el color exacto **100% sólido** desde `0%` hasta `env(safe-area-inset-top, 0px)` / `env(safe-area-inset-bottom, 0px)` antes de difuminar hacia `transparent`. Esto impide que halos de luz (`.lightSourceGlow`), estrellas de `<ConstellationCanvas />` o scroll del contenido tiñan la zona del reloj/notch o barra inferior.
4. **Prohibido montar superficies en ramas ocultas por CSS (`display: none`):**
   - CSS `display: none` **no desmonta React ni evita `useLayoutEffect`**. Nunca renderizar `<AtmosphericBackground>` ni llamar `registerSystemBarSurface(...)` dentro de bloques ocultos solo por `@media` (como un panel solo desktop). En `AuthLayout`, el `.leftPanel` de escritorio usa `<ConstellationCanvas />` directo y **no** `<AtmosphericBackground>`, dejando que en móvil `< 768px` la superficie activa siga siendo `'app'` (`var(--page)`).
5. **Contención de `!important` (Regla R10):**
   - Si una superficie entra en `@media (prefers-reduced-motion: reduce)`, agrupar el selector dentro de una regla existente o declarar `transition: none;` sin sumar nuevos `!important` fuera del presupuesto auditado.

---

### 16.4 Inventario Verificado de Módulos (Cobertura 100%)

| Módulo / Ruta | Superficie Activa | Mecanismo y CSS Verificado | Estado |
| :--- | :--- | :--- | :--- |
| **`index.html` + `public/manifest.json`** | Inicial `'loading'` -> resuelta por tema | Script pre-render sincrónico, `status-bar-style="default"`, `viewport-fit=cover`, manifest `standalone` `#FAF7F2` | Verificado |
| **`src/index.css` + `ThemeProvider.tsx`** | Sincroniza tema global + fallback `'app'` | `html`/`body` leen `--system-bar-bg` sin animar `background-color`; `syncSystemBarsForTheme(isDark)` en `useLayoutEffect` | Verificado |
| **`RootLayout` + `ProtectedRoute` (`<Suspense>` / guard)** | `'loading'` (`LunarLoading`) | `registerSystemBarSurface('loading')`, `.container` sin transición de fondo, `.topSafeBlend`/`.bottomSafeBlend` sólidos en `env(safe-area-inset-*)` | Verificado |
| **`RootErrorBoundary` / `PageErrorBoundary`** | `'atmospheric'` | `<AtmosphericBackground role="alert">` fullscreen con `.topVignette`/`.bottomVignette` sólidos hasta `safe-area` | Verificado |
| **`CrearPasswordBloqueo`** (`ProtectedRoute`) | `'atmospheric'` | `<AtmosphericBackground fullScreen>` + `<Modal>` encima (`overflow` sin cortar `safe-area`) | Verificado |
| **`OnboardingPage`** (`/onboarding`) | `'atmospheric'` | `<AtmosphericBackground className={styles.page}>` en carga (`OnboardingSkeleton`) y pasos; `padding-top` con `env(safe-area-inset-top)` | Verificado |
| **`AuthLayout` + todas las pantallas Auth** (`/login`, `/register`, `/login/telefono`, `/auth/verificar-email`, `/auth/verificar-telefono`, `/auth/recuperar-password`, `/reset-password`) | `'app'` (`--page`) | En móvil (`<768px`), `.mobile` cubre viewport sin `background` transition; `.leftPanel` desktop usa `<ConstellationCanvas />` (sin `<AtmosphericBackground>`) | Verificado |
| **`NotFoundPage`** (`*` y `/app/*`) | `'atmospheric'` | `<AtmosphericBackground role="main">` empuja `'atmospheric'` en pila LIFO sobre `ThemeProvider` / `AppLayout` | Verificado |
| **`TermsPage`** (`/terminos`) | `'surface'` (`--surface`) | `registerSystemBarSurface('surface')`; `.header` sticky en `top: 0` + `.container` + `.footer` sin transición de `background-color` y con `safe-area-inset-top/bottom` | Verificado |
| **`AppLayout` + módulos `/app/*`** (`Dashboard`, `Billeteras`, `BilleteraDetalle`, `Transacciones`, `Analisis`, `Presupuestos`, `Metas`, `LoQueSeRepite`, `Perfil`, `Tools`, `AdminPage`, `DisenoPage`) | `'app'` (`--page`) | `.main` con `background: var(--page)` y `transition: color 0.2s ease`; `.content` en móvil compensa `env(safe-area-inset-top)` sin cabecera opaca fija arriba; `MobileBottomNav` flota con `safe-area-inset-bottom` | Verificado |
| **`SuscripcionesPage` (`.emptyState` full-bleed)** | `'app'` (`--page`) | `.emptyRoot` sangra hasta `safe-area-inset-top` con `.emptyState { background: var(--page); }` y transición explícita sin `background-color` | Verificado |
| **`AnimacionPreviewPage`** (`/animacion`, `/app/animacion`) | `'loading'` (o `'atmospheric'` en tab `ambient`) | `.pageRoot` con `#FAF7F2` / `#060B14` y `transition: color 0.2s ease` sin lag de fondo; tabs `hero`/`ambient` delegan en pila LIFO | Verificado |
| **Modales, Sheets, Drawers y Toast** (`Modal`, `SearchModal`, `MobileMoreSheet`, `NotificacionesDrawer`, `ModalErrorBoundary`, `SileoToaster`) | Preserva superficie activa debajo del backdrop | Overlays usan backdrop translúcido con `z-index: var(--z-modal)` + `backdrop-filter`; bottom sheets compensan `env(safe-area-inset-bottom)`; `sileo.css` móvil posiciona bajo `safe-area-inset-top` | Verificado |

---

### 16.5 Guía Obligatoria para Módulos Nuevos (Playbook y Plantillas)

Antes de crear cualquier página o vista nueva, elegir **exactamente uno** de estos 5 casos y aplicar su patrón completo:

- **Caso A — Pantalla estándar dentro de `/app/*` (`AppLayout`):**
  - Hereda automáticamente `'app'` (`var(--page)`).
  - **No** llamar `registerSystemBarSurface`, **no** colocar `position: sticky/fixed; top: 0` sólido sobre la barra superior en móvil, y respetar el padding del contenedor `.content`.

- **Caso B — Pantalla fullscreen inmersiva / Error / Auth / Onboarding:**
  - Envolver la vista en `<AtmosphericBackground>` (o `<LunarLoading fullScreen>` si es estado de carga inicial). No duplicar `registerSystemBarSurface` en la página hija.
  - Si se usa clase wrapper (`className={styles.pageRoot}`), NO asignar `background`/`background-color` propio encima ni agregar `transition: background-color`.

- **Caso C — Página independiente con cabecera sticky/fixed en `top: 0` (tipo `TermsPage`):**
  1. Si la cabecera en `top: 0` usa `--surface` (`#FFFFFF` / `#131924`), registrar en TSX:
     ```tsx
     useLayoutEffect(() => {
       return registerSystemBarSurface('surface')
     }, [])
     ```
     Si usa un tono distinto permanente, primero agregar la nueva superficie en `SystemBarSurface` y `SYSTEM_BAR_COLORS` (`src/utils/systemTheme.ts`), reflejar su token en `src/index.css` y agregar el assertion en `src/utils/systemTheme.test.ts`.
  2. Incluir `env(safe-area-inset-top, 0px)` en el `padding-top` de `.headerContent` y `env(safe-area-inset-bottom, 0px)` en `.footer`.
  3. En CSS Module, anular el wildcard `*` en `.container` y `.header` (y `.footer` si usa `--surface`) y cubrir **R30**:
     ```css
     .container { transition: color 0.2s ease; }
     .header { position: sticky; top: 0; background: var(--surface); transition: border-color 0.2s ease, color 0.2s ease; }
     @media (prefers-reduced-motion: reduce) {
       .container, .header { transition: none; animation: none; }
     }
     ```

- **Caso D — Bloque interno con sangrado al borde superior en móvil (tipo `SuscripcionesPage` `.emptyRoot`):**
  1. Mantener fondo idéntico a `--page` en el borde superior del bloque (o si es otra superficie completa, usar `registerSystemBarSurface`).
  2. Nunca animar `background` ni `background-color` en la propiedad `transition` del contenedor sangrado y añadirlo a `@media (prefers-reduced-motion: reduce)`.

- **Caso E — Modales, Bottom Sheets, Drawers o Paneles Ocultos Responsive:**
  1. Modales y sheets centrados/anclados abajo usan el `<Modal variant="dialog" | "sheet">` canónico (no cambian `registerSystemBarSurface`, excepto un modal fullscreen opaco edge-to-edge).
  2. Si un componente tiene dos layouts (`desktop` y `mobile`) alternados por CSS `display: none`, **nunca** montar `<AtmosphericBackground>` ni `registerSystemBarSurface` dentro del layout desktop oculto en móvil.

#### Checklist Pre-Push para Cualquier Módulo Nuevo
- [ ] Usa una de las 4 superficies de `SYSTEM_BAR_COLORS` (o amplía `SYSTEM_BAR_COLORS` + `systemTheme.test.ts` si realmente introduce superficie nueva).
- [ ] Ningún contenedor raíz, sticky/fixed `top: 0`, vignette o full-bleed anima `background` ni `background-color` (y todos declaran `transition` sin fondo para neutralizar `*` de `src/index.css`).
- [ ] Todo selector tocado tiene cobertura bajo `@media (prefers-reduced-motion: reduce)` (Regla R30) y cero `!important` nuevos (Regla R10).
- [ ] Se respetan `env(safe-area-inset-top)` y `env(safe-area-inset-bottom)`.
- [ ] Todo contenido móvil de primer nivel respeta `calc(env(safe-area-inset-top, 0px) + var(--mobile-top-clearance, 48px))` (sin duplicar `safe-area-inset-top` dentro de `AppLayout` ni poner `backdrop-filter` en headers opacos sticky `top: 0`).
- [ ] Se agregaron las aserciones de la nueva ruta/CSS en `src/utils/systemTheme.test.ts`.
- [ ] Verificación completa verde antes de commitear: `npm test`, `npm run lint` (`eslint` + `audit:rules`) y `npm run build`.

---

### 16.6 Zona de Desenfoque / Transición Superior en iOS 26 (Dynamic Island / Pocket Blur)

1. **Diagnóstico empírico verificado:**
   - En iOS 26 (iPhone con Dynamic Island como iPhone 16 Pro, Safari y PWA `standalone` con `apple-mobile-web-app-status-bar-style="default"`), el sistema proyecta un degradado progresivo suave (*scroll pocket / progressive blur feather*) por debajo de la línea de `env(safe-area-inset-top)` para fundir la transición entre la barra de estado y el contenido desplazable.
   - Mediante análisis píxel a píxel sobre capturas reales en iPhone 16 Pro (`DashboardPage`, `TransaccionesPage` y `PresupuestosPage`), el desvanecimiento alcanza exactamente **~36.0–36.4 CSS px** por debajo de `env(safe-area-inset-top, 0px)` (~95 CSS px desde el borde físico superior). El espaciado previo de `16px–24px` dejaba los encabezados y botones superiores dentro de ese tramo difuminado.
   - Nota CSS: en la app web propia **no existe** ningún overlay CSS `blur()` superior; el único `backdrop-filter` estructural en cabecera era redundante en `TermsPage.module.css` (`.header` ya opaco con `var(--surface)` en `top: 0`), el cual se eliminó para no sumar doble desenfoque sobre iOS.

2. **Token canónico único (`--mobile-top-clearance: 48px` en `src/styles/tokens.css`):**
   - `36.4px` de alcance máximo de transición + `11.6px` de margen de seguridad (Display Zoom / Larger Text) = **`48px`** (`calc(env(safe-area-inset-top, 0px) + var(--mobile-top-clearance, 48px))`), alineado con `--space-5xl`.

3. **Reglas obligatorias de holgura superior en toda la app:**
   - **Propietario único de `env(safe-area-inset-top)`:** En todas las pantallas `/app/*` y `/admin/*`, el shell [`AppLayout.module.css`](file:///c:/Users/sebas/OneDrive/Documentos/GitHub/argentum-frontend/src/components/layout/AppLayout/AppLayout.module.css) (`.content` en `max-width: 767.98px`) aplica el padding superior único `calc(var(--mobile-top-clearance, 48px) + env(safe-area-inset-top, 0px))`.
   - **Prohibido duplicar `env(safe-area-inset-top)` o sumar padding superior en hijos de `AppLayout`:** Ninguna página hija dentro de `AppLayout` puede agregar `env(safe-area-inset-top)` ni `padding-top > 0` en móvil (`< 768px`). Todo contenido arranca exactamente en `48px + safe-area`. Excepción acoplada: bloques full-bleed con margen negativo superior (como [`SuscripcionesPage.module.css`](file:///c:/Users/sebas/OneDrive/Documentos/GitHub/argentum-frontend/src/pages/app/suscripciones/SuscripcionesPage.module.css) `.emptyRoot` y `.emptyState`) deben referenciar obligatoriamente `var(--mobile-top-clearance, 48px)` en ambos lados para mantener simetría exacta.
   - **Cero `backdrop-filter` sobre cabeceras opacas sticky `top: 0`:** Toda barra opaca anclada en `top: 0` (`TermsPage`) omite `backdrop-filter` y respeta `padding-top: calc(env(safe-area-inset-top, 0px) + var(--mobile-top-clearance, 48px))` en móvil (`< 768px`), ajustando `scroll-margin-top` para anclas internas.
   - **Tope vertical en Modales y Bottom Sheets (`Modal.module.css`):** Para evitar que hojas altas en teléfonos grandes alcancen la franja blur superior, `.sheet` y `@media (max-width: 767.98px) .container` imponen `max-height: min(var(--modal-max-h), calc(100dvh - env(safe-area-inset-top, 0px) - var(--mobile-top-clearance, 48px)))`.
   - **Alineación unificada en pantallas standalone, controles flotantes y toasts:** Todo componente fuera de `AppLayout` o `position: fixed` en el borde superior en móvil usa `var(--mobile-top-clearance, 48px) + env(safe-area-inset-top, 0px)`.

4. **Mapa completo de cobertura superior en móvil (`< 768px`):**

| Módulo / Elemento | Archivo CSS / TSX | Mecanismo aplicado |
| :--- | :--- | :--- |
| **Token global** | `src/styles/tokens.css` | `--mobile-top-clearance: 48px;` |
| **Shell `/app/*` y `/admin/*`** (Dashboard, Billeteras, BilleteraDetalle, Transacciones, Analisis, Presupuestos, Metas, LoQueSeRepite, Perfil, Herramientas, Admin, Diseno + todos los Skeletons) | `src/components/layout/AppLayout/AppLayout.module.css` | `.content` móvil con `padding-top: calc(var(--mobile-top-clearance, 48px) + env(safe-area-inset-top, 0px))` |
| **Normalización interna `/app/*`** | `PerfilPage.parte1.css`, `DashboardPage.parte1.css`, `LoQueSeRepitePage.module.css`, `AnalisisPage.module.css`, `DisenoPage.module.css` | Eliminado doble `env(safe-area-inset-top)` en Perfil; `padding-top: 0` móvil para alineación exacta en `48px` |
| **Sangrado full-bleed Suscripciones** | `src/pages/app/suscripciones/SuscripcionesPage.module.css` | `.emptyRoot` (margen negativo) y `.emptyState` sincronizados con `var(--mobile-top-clearance, 48px)` |
| **Términos y Condiciones (`/terminos`)** | `src/pages/TermsPage.module.css` | Removido `backdrop-filter` de `.header`; `.headerContent` móvil a `+ var(--mobile-top-clearance, 48px)` y `.section` `scroll-margin-top` compensado |
| **Auth (`/login`, `/register`, `/login/telefono`, `/auth/*`, `/reset-password`)** | `src/components/auth/AuthLayout/AuthLayout.module.css` | Superficie `authHero` (`--auth-hero-bg`), `.mobileHeroTopBlend` fijo en `top` con `--mobile-top-clearance`, `.mobileSheetBottomBlend` fijo en `bottom` con `--surface`, `.standalone` y `.themeToggle` alineados |
| **Botón flotante de tema** | `src/components/ui/ThemeToggle/ThemeToggle.module.css` | `.floating` móvil en `top: calc(env(safe-area-inset-top, 0px) + var(--mobile-top-clearance, 48px))` |
| **Onboarding (`/onboarding`)** | `src/pages/onboarding/OnboardingPage.module.css` | `.page` móvil con `padding-top: + var(--mobile-top-clearance, 48px)`, `padding-bottom: + 48px` sobre viñetas fijas de `AtmosphericBackground` y `.header` `padding-right: 52px` para despejar `ThemeToggle` |
| **Bloqueo crear contraseña** | `src/components/auth/CrearPasswordBloqueo/CrearPasswordBloqueo.module.css` | `.bgHeader` móvil (`< 768px`) a `+ var(--mobile-top-clearance, 48px)` |
| **Preview Admin (`/animacion`, `/app/animacion` e íconos)** | `AnimacionPreviewPage.module.css`, `IconPlayground.tsx` | `.reopenControlsBtn`, `.modularShowcase` e `IconPlayground` en móvil despejan `env(safe-area-inset-top) + var(--mobile-top-clearance, 48px)` |
| **Pantallas de carga, Error 404 y ErrorBoundaries** | `LunarLoading.module.css`, `AtmosphericBackground.module.css` | Conservan velos opacos sobre el safe area e inyectan `padding-top: + var(--mobile-top-clearance, 48px)` en móvil |
| **Modales y Bottom Sheets** | `src/components/ui/Modal/Modal.module.css` | `.sheet` y `.container` móvil limitados por `min(var(--modal-max-h), calc(100dvh - env(safe-area-inset-top, 0px) - var(--mobile-top-clearance, 48px)))` |
| **Toasts móviles (`Sileo`)** | `SileoToaster.tsx`, `src/styles/sileo.css` | `[data-sileo-viewport]` y `offset.top` unificados en `calc(var(--mobile-top-clearance, 48px) + env(safe-area-inset-top, 0px))` |

---

### 16.7 Difuminado Edge-to-Edge con Barras del Sistema en iOS (iPhone 16 Pro / iOS 18 y iOS 26 Liquid Glass) y Android

1. **Diagnóstico técnico de plataformas móviles:**
   - **iOS 15–18 Safari / PWA y Android Chrome / Edge:** leen `<meta name="theme-color">` y el `background-color` de `<html>`/`<body>` sincronizados por `src/utils/systemTheme.ts` (`registerSystemBarSurface`).
   - **iOS 26 Safari (Liquid Glass):** ignora `<meta name="theme-color">` para el tinte dinámico de las barras superior e inferior y aplica un algoritmo de muestreo de bordes por prioridad: **1)** elementos `position: fixed` / `sticky` pegados a `top: 0` o `bottom: 0` con color de fondo, **2)** `background-color` de `<body>`, **3)** fallback del sistema.
   - **Fallas típicas que esta norma elimina:**
     - Viñetas en `position: absolute` dentro de pantallas con scroll (`Onboarding`, `Register`): al scrollear desaparecen y las tarjetas blancas chocan en seco contra la Dynamic Island / Centro de Notificaciones o la barra inferior.
     - Viñetas anidadas dentro de capas decorativas con `z-index: 0` (`.decorationsLayer`): quedan **detrás** de las cards (`z-index: 10`) y nunca las difuminan.
     - Pantallas bicolor (p. ej. Auth móvil con cielo `--auth-hero-bg` arriba y hoja `--surface` abajo): sin sello `position: fixed; bottom: 0` en `--surface`, Safari iOS 26 muestrea `<body>` y tiñe la barra inferior de azul marino debajo de una hoja blanca.

2. **Reglas obligatorias para todo shell y módulo móvil (`<= 767.98px`):**
   - **Sellos fijos en ambos bordes (`top` y `bottom`):**
     - Borde superior: `position: fixed; top: var(--alto-sin-conexion, 0px); left: 0; right: 0;` con altura `calc(env(safe-area-inset-top, 0px) + var(--mobile-top-clearance, 48px))`, degradado multi-stop hacia `transparent` y franja sólida `::before` de `height: max(2px, env(safe-area-inset-top, 0px))` con el color exacto del borde superior.
     - Borde inferior: `position: fixed; bottom: 0; left: 0; right: 0;` con franja sólida de `height: max(2px, env(safe-area-inset-bottom, 0px))` en el color exacto de la superficie inferior (en pantallas bicolor usa el color de la hoja inferior, no el de `<body>`) + velo degradado hacia arriba que difumina el contenido scrolleado.
   - **Jerarquía estricta de `z-index`:**
     - Capa decorativa de fondo: `0`
     - Contenido / cards scrolleables: `10`
     - Sellos/viñetas edge-to-edge fijas (`pointer-events: none`): `20–25` (siempre **encima** de cards, nunca dentro de un contenedor `z-index: 0`)
     - Controles flotantes (`ThemeToggle.floating`): `50`
     - Modales y sheets (`--z-modal`): `500`
     - Toasts y banner offline (`--z-toast`): `600`
   - **Snap instantáneo de tema y paridad dark mode:** todo sello/viñeta declara `transition: none;` (cero lag al alternar tema) y cubre explícitamente ambos selectores `:global([data-theme="dark"])` y `:global(.dark)`.
   - **Despeje inferior real:** las vistas con velo inferior fijo garantizan `padding-bottom` suficiente (ej. `max(20px, calc(env(safe-area-inset-bottom, 0px) + 20px))` en hojas compactas o `calc(env(safe-area-inset-bottom, 0px) + 48px)` en páginas con viñeta de `44px`) para que el último link o pie no quede tapado por el difuminado.

3. **Estado de verificación y despliegue por módulo (custodiado por `src/utils/systemTheme.test.ts`):**

| Shell / Módulo | Superficie Top → Bottom | Estado |
| :--- | :--- | :--- |
| **`AuthLayout` móvil** (Login, Register, Recuperar, Reset, Verificar Email/Tel, PhoneLogin, CrearPasswordBloqueo) | `authHero` (`--auth-hero-bg`) → `--surface` (`.mobileHeroTopBlend` + `.mobileSheetBottomBlend` fijos `z-index: 20`) | Verificado y blindado en test |
| **`AtmosphericBackground` + `OnboardingPage`** (y `NotFound`, `ErrorBoundary`, `CrearPasswordBloqueo` tablet/desktop) | `atmospheric` (`#FAF4EC` / `#020408`) → `atmospheric` (`.topVignette` y `.bottomVignette` fuera de `.decorationsLayer`, fijos `z-index: 25` en móvil + `padding-bottom` 48px en Onboarding) | Verificado y blindado en test |
| **`DashboardPage` móvil + `MobileBottomNav`** (`/app/dashboard` en `<= 767.98px`) | `dashboardHero` (`--dashboard-hero-bg` `#0C1728` / `#08101E`) → `--page` (`.mobileHeroTopBlend` fijo `z-index: 25` con conmutación por `IntersectionObserver` a `.mobileHeroTopBlendScrolled` + `registerSystemBarSurface('dashboardHero')` ↔ `'app'` en scroll; `.bottomScrim::after` sólido en `--page` en `MobileBottomNav`) | Verificado y blindado en test |
| **Resto de módulos `/app/*` (`AppLayout`, `TermsPage`, `LunarLoading`, etc.)** | Pendiente de auditoría integral por módulo en la siguiente fase | Próxima fase |

---

## 17. Norma Canónica de Márgenes, Contenedores y Ritmo Vertical de Módulos (Desktop y Mobile)

### 17.1 Principio de Propietario Único del Shell (`AppLayout`)
Para garantizar alineación matemática perfecta y ausencia de saltos o desalineaciones visuales al cambiar de pantalla:
1. **El contenedor [`AppLayout.module.css`](file:///c:/Users/sebas/OneDrive/Documentos/GitHub/argentum-frontend/src/components/layout/AppLayout/AppLayout.module.css) es el ÚNICO dueño de los márgenes y rellenos perimetrales exteriores:**
   - **Márgenes laterales (Eje X):**
     - Mobile (`< 768px`): `var(--container-px-mobile, 20px)`.
     - Tablet (`768px - 1023,98px`): `var(--container-px-tablet, 32px)`.
     - Desktop (`>= 1024px`): `var(--container-px-desktop, 48px)`.
     - *Prohibición:* Ninguna página o módulo hijo dentro de `/app/*` puede declarar `padding-inline` propio, `max-width` artificial centrado con `margin: 0 auto` (como el previo `1440px` de Análisis), ni márgenes que desplacen los bordes izquierdo o derecho respecto al resto de la aplicación.
   - **Margen inferior y despeje de barra flotante (Eje Y Bottom en Móvil):**
     - La barra de navegación móvil [`MobileBottomNav`](file:///c:/Users/sebas/OneDrive/Documentos/GitHub/argentum-frontend/src/components/layout/MobileBottomNav/MobileBottomNav.module.css) mide 56px de alto y flota a `calc(24px + env(safe-area-inset-bottom, 0px))`.
     - `AppLayout.module.css` gestiona centralizadamente el despeje mediante `.main { padding-bottom: calc(110px + env(safe-area-inset-bottom, 0px)); }` y `.content { padding-bottom: 24px; }`.
     - *Prohibición:* Queda terminantemente prohibido que módulos o vistas hijas agreguen `padding-bottom` con `safe-area-inset-bottom` o reservas extras (como los previos `88px` de Dashboard, `96px` de BilleteraDetalle o `88px` de Tools). Esto duplicaba el despeje generando vacíos blancos antiestéticos al llegar al final del scroll.
   - **Margen superior en escritorio (Eje Y Top en Desktop):**
     - El encabezado desktop unificado es flotante (`56px` + `12px` top) y `AppLayout.module.css` aplica `padding-top: 68px` en `.main` y `padding: 40px ...` en `.content`.
     - *Prohibición:* Las páginas hijas inician inmediatamente con su encabezado a `padding: 0`. Prohibido añadir `padding-top: 24px` propio en desktop (como el previo en `LoQueSeRepitePage`), que hacía descender el título respecto a las demás pantallas.
   - **Contenedor centrado en monitores amplios (`AppLayout`):** `.content` limita su ancho con `max-width: var(--content-max-w)` (`1440px` base, `1600px` en `>= 1920px`, `1760px` en `>= 2560px`) y se centra mediante `margin-inline: auto`.
   - **Alcance ampliado de R35:** La regla `R35` en `scripts/audit-design-rules.mjs` audita **todos** los archivos CSS bajo `src/pages/app/**` (incluyendo subcomponentes como `Tab*.module.css`), prohibiendo `padding-bottom` con `env(safe-area-inset-bottom)` en flujos normales de página y espaciadores `::after` con `height >= 16px` o `safe-area-inset-bottom` en contenedores de página.

### 17.2 Tokens Canónicos de Ritmo Vertical entre Bloques
Los contenedores principales de página (`.page`, `.root`, `.container`) se estructuran como columnas flexibles con la escala canónica:
- **En Celular (`max-width: 767.98px`):** `gap: var(--module-gap-mobile, 16px);` (o `20px` según densidad).
- **En Computadora (`min-width: 768px`):** `gap: var(--module-gap-desktop, 24px);`.
- **Prohibición de espaciadores artificiales:** Prohibido el uso de pseudoelementos `::after` con alturas fijas (`16px`, `32px`, `36px`) para forzar holgura al final de las páginas.

### 17.3 Plantilla Base para la Raíz de Nuevos Módulos
```css
/* MiModuloPage.module.css */
.page {
  width: 100%;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--module-gap-mobile, 16px);
  box-sizing: border-box;
}

@media (max-width: 767.98px) {
  .page {
    padding-top: 0;
  }
}

@media (min-width: 768px) {
  .page {
    gap: var(--module-gap-desktop, 24px);
  }
}
```

---

## 18. Norma Canónica de Listas Desplegables (Dropdowns) y Selectores Unificados

### 18.1 Reemplazo Absoluto de `<select>` Nativo (`SelectInput`)
Para mantener coherencia estética, consistencia de interacciones y accesibilidad táctil óptima en todos los tamaños de pantalla:
1. **Componente Canónico:** Toda lista desplegable de selección simple en módulos de la app (`pages/app/**`) debe implementarse exclusivamente con `SelectInput` (`import { SelectInput, type SelectOption } from '@/components/ui'`).
2. **Prohibición de `<select>` nativo:** Queda terminantemente prohibido utilizar el elemento HTML nativo `<select>` en módulos de la aplicación. Esta restricción está custodiada por la regla de auditoría **R34** con línea base 0. Un `<select>` nativo romperá `npm run audit:rules` y abortará automáticamente `git push`.

### 18.2 Comportamiento Responsive Adaptativo
`SelectInput` adapta su renderizado automáticamente según el ancho del viewport:
- **En Computadora / Desktop (`min-width: 768px`):**
  - Se abre como panel flotante elevado portalizado en el `document.body` (`z-index: var(--z-modal)`).
  - Posicionamiento dinámico con detección de límites de ventana para prevenir desbordes laterales.
  - Altura máxima acotada (`max-height: 280px`) con scroll vertical nativo suave para listas extensas.
  - Soporte de tamaño compacto (`size="sm"`) con altura de 36px y tipografía de 13px para filtros, encabezados y barras de control secundarias (como en Análisis y comparativas).
- **En Celular / Mobile (`max-width: 767.98px`):**
  - Se transforma automáticamente en Bottom Sheet modal canónico (`Modal variant="sheet"`).
  - Áreas táctiles cómodas de al menos 44px de altura por ítem (`padding: 13px 14px`), eliminando dificultades de selección en pantallas pequeñas.
  - Título contextual claro, backdrop difuminado y cierre intuitivo por pulsación externa o botón de cierre.

---

## 19. Norma Canónica de Nomenclatura de Monedas: "Pesos" y "Dólares" (Sin "ARS" ni "USD" en la UI)

### 19.1 Principio de Experiencia Humana y Sin Tecnicismos
Para evitar frialdad bancaria y siglas técnicas innecesarias en la interfaz:
1. **Regla de Oro:** En ningún texto, etiqueta, menú desplegable, botón, badge, pill, tooltip o mensaje visible para el usuario final deben aparecer las siglas técnicas de código ISO "ARS" ni "USD".
2. **Nombres Canónicos:**
   - Para moneda local se utiliza siempre la palabra **"Pesos"** (o "pesos").
   - Para moneda extranjera se utiliza siempre la palabra **"Dólares"** (o "dólares").
3. **Preservación del Modelo Interno (Sin Roturas):** Los modelos de datos, columnas de base de datos, enums de TypeScript/Python (`'ARS' | 'USD'`), parámetros de consulta y endpoints de API continúan utilizando los identificadores estándar `'ARS'` y `'USD'`. La transformación a "Pesos" y "Dólares" se realiza en la capa de presentación mediante el helper centralizado [`formatMoneda(moneda)`](file:///c:/Users/sebas/OneDrive/Documentos/GitHub/argentum-frontend/src/utils/format.ts).
4. **Candado Pre-Push (R36):** La regla automática **R36** en `scripts/audit-design-rules.mjs` verifica que ningún archivo de vista o componente renderice directamente las palabras "ARS" o "USD" en la UI visible. Si se detecta alguna ocurrencia, el hook pre-push aborta el `git push` de manera inmediata.

---

## 20. Norma Canónica de Botones de Cierre y Descarte Circulares (`border-radius: 50%`)

### 20.1 Principio de Forma y Microinteracción Unificada
Para garantizar consistencia visual absoluta en todas las ventanas, modales, paneles laterales y hojas deslizantes (sheets):
1. **Forma Circular Universal:** Todo botón de cierre de panel, modal, drawer o sheet con ícono de cruz `X` (clases `*closeBtn*`, `*closeButton*`, `*sideMenuCloseBtn*`, `*sheetCloseBtn*`, `*modalCloseBtn*`, etc.) debe tener obligatoriamente forma perfectamente circular mediante `border-radius: 50%` (o `9999px`). Queda terminantemente prohibido el uso de recuadros cuadrados o rectangulares con bordes semi-redondeados (ej. `border-radius: 8px` o `10px`).
2. **Dimensiones y Espaciado Canónicos:**
   - Diámetro canónico: `width: 32px; height: 32px;` (o `28px` a `32px` según densidad visual).
   - Centrado estricto: `display: inline-flex; align-items: center; justify-content: center;` con `flex-shrink: 0;`.
   - Borde: `border: none;`.
3. **Tokens de Color y Estados de Interacción:**
   - **Reposo:** `background: var(--surface-alt); color: var(--text-2);`.
   - **Hover / Active:** `background: var(--border); color: var(--text);`.
   - **Focus visible:** `outline: 2px solid var(--primary); outline-offset: 2px;` (o `box-shadow: var(--focus-ring);`; prohibido pasar `var(--focus-ring)` dentro de `outline`).
   - **Transición suave:** `transition: background-color 120ms ease, color 120ms ease;` con cobertura `prefers-reduced-motion: reduce`.
4. **Candado Pre-Push (R37):** La regla automática **R37** en `scripts/audit-design-rules.mjs` verifica que ningún archivo CSS de vistas (`pages/app/**`) o componentes (`components/**`) declare botones de cierre con `border-radius` no circular. Cualquier transgresión aborta inmediatamente el `git push`.

---

## 21. Botón de Colapso Unificado (`CollapseToggle`)

### 21.1 Principio de Acción Colapsable y Microinteracción
Para todas las tarjetas, secciones o bloques de informe que admitan plegado o despliegue en cabeceras:
1. **Componente Canónico Universal:** Se utiliza exclusivamente `CollapseToggle` (`import { CollapseToggle } from '@/components/ui'`). Prohibido terminantemente duplicar código de toggles colapsables con cajas/botones duros ad-hoc (`toggleCollapseBtn`, etc.).
2. **Diseño Visual e Integración:**
   - **Contenedor:** Fondo transparente, sin bordes toscos, alineación inline-flex con `gap: var(--space-xs, 4px)`.
   - **Pill Badge:** Píldora de estado (`comerciosBadge`, `height: 20px`, `border-radius: 9999px`, fondo `rgba(var(--primary-rgb), 0.1)`, texto `var(--primary)` o `#93c5fd` en dark mode) con texto dinámico `"Ocultar"` (cuando está expandido) y `"Modificar"` (cuando está colapsado).
   - **Chevron Dinámico:** Ícono `ChevronDown` (18px, color `var(--text-3)`) con rotación fluida de 180° (`transform: rotate(180deg)`) con curva `cubic-bezier(0.16, 1, 0.3, 1)`.
   - **Mobile-First:** En pantallas angostas (`<= 639px`), la píldora se oculta automáticamente para priorizar el espacio de los títulos, conservando el chevron táctil.
   - **Polimorfismo:** Admite `as="button"` (por defecto, accesible e interactivo) o `as="div"` (para cabeceras donde el bloque padre ya es un botón).
3. **Candado Pre-Push (R38):** La regla automática **R38** en `scripts/audit-design-rules.mjs` previene la declaración de botones de colapso o clases ad-hoc (`toggleCollapseBtn`, etc.) en vistas o componentes, obligando al uso de `CollapseToggle`.

---

## 22. Admin (fase_j3b_panel_admin y fase_j3b2_panel_admin)
- Celular (`< 768px`): muestra solo Usuarios (lista y detalle); `PageSummaryBar`, pestañas, Diseño, WhatsApp e IA, Tareas y Registro solo desde `768px`.
- Estética alineada con Perfil > Seguridad (`.sectionCard` y `.securityRow`) y `PageSummaryBar`; raíz `.page` según §17 sin `!important` ni siglas `ARS`/`USD` visibles.
- Estados de uso con punto de 8 px + texto (`estadoVisual`) y `AvatarUsuario` como único `<img>` del admin (`referrerPolicy="no-referrer"` + iniciales).
- `SegmentedControl` mantiene sus etiquetas en una sola línea en desktop (`>= 768px` con `white-space: nowrap` y columnas iguales vía `grid-auto-columns: 1fr`); filtros en lista con container query (`@container`).
- WhatsApp e IA en grilla de 2/3 columnas con alto propio (`align-items: start`) y tarjeta Conversaciones plegable con `ui/CollapseToggle`.
- `IdentidadModal` con botones `fullWidth` y foco en email al eliminar; cargas con `SkeletonAdmin` y helpers en `src/utils/admin.ts`.

---

## 23. Pantallas de referencia y contenido variable
- **Anchos de referencia de celulares (CSS px):** 360 (Galaxy S24, J7 y la mayoría de Android de entrada), 375 (iPhone SE), 393 (iPhone 16/17), 412 (S24 Ultra, Pixel), 440 (iPhone Pro Max); celular hasta `767,98px` (`< 768px`), tablet `768px - 1023,98px`, escritorio `>= 1024px`. Todo componente se diseña para que se vea bien desde 360 hasta 440 sin cortes ni textos partidos feos, y se verifica en esos cinco anchos.
- **Excepción única de corte (`1199,98 / 1200`):** solo el header de computadora
  (`AppLayout.module.css`) usa además el corte `1199,98 / 1200` para mostrar el nombre y
  el email del usuario únicamente desde 1200 px. Ningún otro archivo puede usarlo.
- **Área segura inferior:** iPhone con barra de inicio = 34px; SE, Galaxy y navegadores = 0. Nada se diseña asumiendo un valor fijo.
- **Responsive vs. contenido variable:** Lo que depende del ancho de pantalla va en media queries (o container queries) apoyadas en estos puntos y en JS con `useViewport` (`src/hooks/useViewport.ts`); lo que depende del largo del contenido (montos, nombres) se prueba con el peor caso real (por ejemplo `"$ 5.393.731,05"`). Montos que no entran: `MontoFit` (`src/components/ui/MontoFit`) muestra completo o corto (`formatMontoCorto`), nunca `'…'` ni achicando la letra. `PageSummaryBar`: todo ítem con monto lleva `valorCorto`. Gráficos de barras (Presupuestos y Metas): columna mínima 86px; asoma media barra si no entran todas; nombre hasta 2 renglones.
- **Botones del pie de modal:** Los botones del pie de un modal no llevan montos en la etiqueta y llevan padding horizontal de 16px.
- **Un solo margen debajo del último botón:** en mobile debajo del último botón debe haber UN solo margen, igual a `--modal-footer-pad-bottom`; el `.content` del `Modal` con padding normal ya aporta ese margen cuando es el último hijo, así que un pie propio adentro del contenido lleva padding inferior `0` en mobile, y un modal `noPadding` aporta el margen en su propio pie. Todo modal o bottom sheet nuevo se mide en 360, 375, 393, 412 y 440px con 0 y 34px de área segura antes de darlo por bueno.
- **Pie pegajoso en modales:** Un pie `position: sticky` adentro de un contenedor con scroll se ancla descontando el padding del contenedor; en mobile su `bottom` y su `margin-bottom` valen `calc(-1 * var(--modal-footer-pad-bottom))` para quedar a un solo margen del borde.
- **Piso de letra 11px:** todo texto legible tiene un mínimo de `11px`; única excepción documentada: la letra de respaldo dentro de un ícono o avatar de `<= 20px` (no es texto de lectura).
- **Zona táctil mínima 44px:** todo elemento interactivo alcanza al menos `44 × 44px` de área táctil usando `::before` o `::after` con `inset` negativo sin cambiar el tamaño visible. Vale para todo botón de cerrar del front; lo controla U7 de uiResponsive.test.ts.
- **`white-space: nowrap` protegido:** solo se permite en un bloque con `text-overflow: ellipsis` y atributo `title` con el texto completo, en `MontoFit`, o con comentario `/* nowrap-ok: <motivo> */` en la misma línea.
- **Control de cobertura y cero legado (cierre F8):** `src/styles/responsiveAreas.test.ts` (`AREAS` + lista cerrada `SIN_PANTALLA`, test `COBERTURA`) cubre el 100% de `.css` y `.tsx` (no test) de `src/`, y `src/styles/puntosDeCorte.test.ts` fija `TOPE_LEGADO = 0` (`LEGADO = {}`) y cero `matchMedia` de ancho fuera de `useViewport.ts`. Excepciones de terceros documentadas: `GoogleLoginButton` (`toque-ok`, iframe 40px de Google) y `sileo.css` (`--sileo-width: 100%` acotado en `@media (max-width: 767.98px)`). Al sumar una carpeta o pantalla nueva, agregarla a `AREAS` en `responsiveAreas.test.ts`.
- **Orden de cascada `@media` (FC1):** En cada archivo `.css` (y en sus partes, en el orden de `@import`) todo bloque `@media` va DESPUÉS de las reglas base de los mismos selectores; si se mueven o fusionan bloques `@media`, nunca subirlos arriba de la regla base. Lo controla `src/styles/cascadaMedia.test.ts`.
- **Montaje único en layouts responsive (FC1):** Un layout nunca dibuja dos veces el mismo contenido para celular y escritorio; se elige con `useViewport`.
- **Etiquetas en un renglón y frases que bajan (decisión 2A):**
  De 320 a 1440 px, títulos, montos, fechas, botones, chips, etiquetas y nombres
  (cuentas, tarjetas, categorías, servicios, personas) nunca se cortan, ni ganan
  "…" nuevo, ni se parten en dos renglones o filas; una frase de lectura (oración
  con verbo: subtítulo, descripción, ayuda o nota) sí puede bajar de renglón.





---

## 24. Sin conexión (decisión 6A)
- La web funciona **sin service worker** de caché offline. Los killswitches de `public/` (`sw.js`, `pwa-sw.js`, `registerSW.js`) y el desregistro al inicio en `src/main.tsx` se conservan intactos para limpiar service workers viejos de dispositivos que entraron antes.
- El aviso de estado de red (`src/components/ui/SinConexion/SinConexion.tsx`) se monta
  una sola vez en `RootLayout.tsx`: barra fija de ancho completo en `top: 0` con
  `env(safe-area-inset-top)`, `role="status"` y `aria-live="polite"`. Escribe su alto en
  `--alto-sin-conexion` en `:root` (`0px` al ocultarse) para que headers, layouts, modales
  y toasts bajen sin quedar tapados, y desaparece a los 3 segundos de volver la conexión.
- En `src/utils/errorMessages.ts`, los errores de red o timeout sin `response` devuelven `"No hay conexión. Probá de nuevo cuando vuelva internet."`.

---

## 25. Foco en inputs embebidos dentro de cards (Prohibición de recuadro interno — 01/12/2026)
- **Principio obligatorio (decisión permanente de Sebastián):** En todos los módulos donde un `<input>` transparente (`border: none; background: transparent`) vive dentro de un card o wrapper compuesto que lo recubre (por ejemplo `MontoInput` / `.montoHeroField`, `BankPickerModal` `.saldoInput`, `AlertasPorcentajeCampo` `.porcentajeField`, `TarjetaModal` `.cardDigitsInput` / `.cycleValueInput` / `.percepcionInputNumber`, `Tools` `.fwNumInput` / `.wbCustomInput`, `FilterBar` `.popoverSearchInput`, `PhoneLoginPage` `.phoneInput`, `SearchModal` `.input`), el foco visual se marca **únicamente en el contenedor externo** mediante `:focus-within`.
- **Prohibición:** El `<input>` interno nunca debe dibujar `outline` ni `box-shadow` en `:focus` ni `:focus-visible` (`outline: none; box-shadow: none;`), para evitar el doble recuadro dentro del card.
- **Control automático:** Custodiado por `AC.7` en `src/styles/accesibilidad.test.ts` (en coexistencia con `AC.4`, que valida `:focus-within` en el archivo CSS).
- **Badge de moneda en `ActualizarSaldoModal`:** No incluir `.monedaBadge` en el header porque la moneda ya aparece en `MontoInput`.
- **Pregunta de saldo en Dashboard (`AvisosConfianza`):** Nunca se muestra ni solicita para billeteras de efectivo (`es_efectivo === true`), únicamente para el resto de billeteras operativas.

---

## 26. Sistema de Color, Modo Claro y Modo Oscuro (*Tinta Nocturna y Plata* — cierre Bloque 5, 20/12/2026)

### 26.1 Arquitectura de Tokens Semánticos Unificados
- **Fuente única de verdad:** `src/index.css` define los tokens cromáticos Light (`:root`) y Dark (`:root.dark, :root[data-theme="dark"], .dark, [data-theme="dark"]`), `src/styles/tokens.css` declara las escalas estructurales, bordes de control (`--border-control`), destructivos (`--error-solid`) y paletas centralizadas de gráficos (`--chart-bar-1..7-*`, `--chart-series-1..10`), y `src/styles/elevation.css` gobierna las sombras y `--shadow-color-rgb`.
- **Paleta Light Mode (identidad cálida marfil):**
  - Superficies: `--page: #F5F4F0`, `--surface: #FFFFFF`, `--surface-modal: #FFFFFF`, `--surface-2: #F9F8F5`, `--surface-alt: #ECEAE4`, `--surface-elevated: #FFFFFF`.
  - Textos: `--text: #0A0D12`, `--text-2: #52565F`, `--text-3: #5C6069`, `--silver: #5B6678`.
  - Acentos y semánticos: `--primary: #0D2045`, `--primary-solid: #0D2045`, `--success: #167343`, `--error: #C0392B`, `--warning: #7A5900`, `--warning-text: #7A5900`, `--info: #1D4ED8`, `--on-light-success: #046C4E`, `--on-light-warning: #92400E`.
- **Paleta Dark Mode *"Tinta Nocturna y Plata"* (definitiva, sin negro puro `#000000` ni `#171F2E`):**
  - Superficies escalonadas: `--page: #0B0D13`, `--surface: #12151E`, `--surface-alt: #151923`, `--surface-modal: #161A24`, `--surface-2: #1B202D`, `--surface-elevated: #1D2230` (`--surface-3: #1D2230`), `--surface-hover: #242A3B`, `--surface-active: #2B3246`.
  - Textos: `--text: #F0F3F8`, `--text-2: #A3AEBF`, `--text-3: #8692A6`, `--silver: #A3AEBF`.
  - Acentos y semánticos: `--primary: #7AA8F8`, `--primary-solid: #376FD1` (hover `#2F63BF`), `--success: #34C78A`, `--error: #F27474`, `--warning: #EAB64D`, `--warning-text: #EAB64D`, `--info: #69B3F8`.
  - Barra superior flotante: vidrio esmerilado nocturno (`--glass-surface: rgba(18, 21, 30, 0.78)`, `--glass-border: transparent`) con sombras ambientales amplias, suaves y difuminadas teñidas de tinta nocturna (`rgba(2, 4, 10, ...)`, sin manchas negras densas `>= 0.70` ni biseles blancos).
- **Política única de superficies elevadas:** Modales y bottom sheets (`Modal.module.css`) usan `var(--surface-modal)`; popovers, menús, dropdowns, tooltips de gráficos y toasts Sileo (`sileo.css`) usan exclusivamente `var(--surface-elevated)`.
- **Textos de alerta (`--warning-text`):** Todo texto o ícono funcional de advertencia en `.css` y `.tsx` (incluyendo `BudgetCard.tsx`, `PresupuestoDetailModal.tsx` y `LaboratorioAvisos.module.css`) usa `var(--warning-text)` (`>= 4.5:1` sobre todas las superficies en Light y Dark). `var(--warning)` y `var(--gold)` quedan restringidos a acentos gráficos, barras y bordes (`>= 3.0:1`).
- **Canales RGB componibles:** `--primary-rgb`, `--success-rgb`, `--warning-rgb`, `--error-rgb`, `--info-rgb`, `--white-rgb`, `--ink-rgb`, `--surface-rgb`, `--page-rgb`, `--auth-hero-rgb`, `--dashboard-hero-rgb` permiten construir velos translúcidos adaptativos con `rgba(var(--*-rgb), <alpha>)`.
- **Tokens sobre superficies fijas:** `--on-dark-*` y `--on-light-*` para héroes, barras de resumen y tarjetas sobre color de entidad.
- **Fuente única de colores bancarios, efectivo y placas de logos:**
  - `src/lib/constants/banks.ts` es la única fuente de verdad para colores de marca bancaria (cero tablas `[data-bank=...]` duplicadas en CSS).
  - `EFECTIVO_BG` centralizado en `billeteras.utils.ts` garantiza coherencia exacta entre `BilleteraCard` y `BilleteraDetallePage`.
  - Todo logo bancario, de red o de servicio externo en UI general aplica conjuntamente `background: var(--logo-plate-bg)` y `border: 1px solid var(--logo-plate-border)` (`transparent` en Light; `rgba(255, 255, 255, 0.92)` + `rgba(255, 255, 255, 0.16)` en Dark).
- **Gráficos Recharts y daltonismo (WCAG 1.4.1 y 1.4.11):** Todas las series y barras cumplen `>= 3.0:1` (`--chart-*`, `--chart-bar-1..7-*`, `--chart-series-1..10`) con diferenciación redundante no dependiente solo del color (tramas, guiones y marcadores diferenciados en `EvolucionCiclosCard` y `DetalleCuotasChart`) y sombras SVG tokenizadas con `--chart-shadow-color`.

### 26.2 Prohibiciones Permanentes y Saneamiento de Tokens (Bloque 5)
- **Prohibiciones cromáticas permanentes:**
  - Cero `#171F2E` en todo `src/`.
  - Cero negro puro `#000000` / `#000` en superficies Dark Mode y cero sombras negras densas (`rgba(0, 0, 0, 0.70+)`).
  - Cero `filter: invert(...)` sobre logos o elementos de UI.
  - Cero rebordes finos blancos/celestes perimetrales en categorías, subcategorías o contenedores de Dark Mode.
  - Cero colores literales (`#hex`, `rgb/rgba`, `hsl/hsla`, `oklch/oklab/lch/lab/hwb`, palabras clave de color ni clases Tailwind de color) fuera de `src/index.css`, `src/styles/tokens.css`, `src/styles/elevation.css`, `src/lib/constants/banks.ts`, catálogos de dominio y excepciones documentadas (`BalanceCard.*`, `SegmentedControl.*`, `WppChatMockup.*`, `AtmosphericBackground.*`, `LunarLoader.*`, banderas de `MontoInput.tsx` y chip EMV de `RealCardPreview.tsx`).
- **Retiro definitivo de aliases residuales, tokens muertos y assets obsoletos (Tanda 5):**
  - **7 aliases retirados (19 usos migrados a tokens canónicos):** `--text-1` (`-> --text`), `--text-secondary` (`-> --text-2`), `--text-muted` (`-> --text-3`), `--danger` (`-> --error`), `--border-color` (`-> --on-dark-border` / `--border`), `--silver-dark` (`-> --text-3`), `--selector-pill-bg-active` / `--selector-pill-text-active` (`-> --primary-solid` / `--primary-contrast`).
  - **11 tokens muertos eliminados de `src/index.css`:** `--bg`, `--surface-card`, `--bg-card`, `--amber`, `--info-border`, `--chart-real`, `--chart-track`, `--indigo`, `--purple-bg`, `--purple-border`, `--loading-text`.
  - **Asset obsoleto eliminado:** `src/assets/vite.svg` (0 referencias en el repositorio).

### 26.3 Paridad Dual de Selectores Dark (`.dark` + `[data-theme="dark"]`) y View Transitions
- `ThemeProvider.tsx` sincroniza atómicamente la clase `.dark` y el atributo `data-theme="dark"` sobre `document.documentElement` y `document.body`, y `index.html` ejecuta anti-FOUC síncrono antes del primer pintado.
- Todo bloque CSS con overrides de modo oscuro empareja ambos selectores en la misma regla (`:global([data-theme="dark"]) .clase, :global(.dark) .clase` en CSS Modules; `[data-theme="dark"], .dark` en CSS global). Excepciones permanentes: `BalanceCard.module.css` y `WppChatMockup.module.css`.
- El cambio entre Light y Dark usa `document.startViewTransition` + `flushSync` (barrido circular GPU desde el origen del disparador) y aplica en `0 ms` bajo `prefers-reduced-motion: reduce`.

### 26.4 Contraste WCAG 2.2 AA y los 10 Candados Automáticos del Bloque 5
- **Regla anti-regresión `R42 = 0` (`scripts/audit-design-rules.mjs`, verificada por `AC.13`):**
  1. `R42.1`: paridad dual obligatoria `.dark` + `[data-theme="dark"]`.
  2. `R42.2`: bloqueo de `#hex`, `rgb/rgba` y `hsl/hsla` numéricos en propiedades de color CSS.
  3. **`R42.2b`** (`scripts/audit-design-rules.mjs`): bloqueo de funciones de color modernas (`oklch`, `oklab`, `lch`, `lab`, `hwb`) y literales dentro de `color-mix(...)`.
  4. **`R42.2c`** (`scripts/audit-design-rules.mjs`): bloqueo de palabras clave de color CSS (`white`, `black`, `red`, `green`, `blue`, `yellow`, `orange`, `gray`, `grey`, `purple`, `pink`, etc.), preservando `transparent`, `currentColor`, `inherit`, `initial`, `unset`.
  5. **`R42.3`** (`scripts/audit-design-rules.mjs`): análisis AST en `.tsx` bloqueando colores literales en `style={{...}}` y atributos SVG JSX (`floodColor`, `fill`, `stroke`, `stopColor`), además de clases Tailwind de color.
- **Suites Vitest de accesibilidad y color (`src/styles/accesibilidad.test.ts` y `src/styles/contraste.test.ts`):**
  6. **`AC.11b`** (`src/styles/accesibilidad.test.ts`): matriz matemática WCAG 2.2 AA ampliada para superficies elevadas (`--surface-modal`, `--surface-elevated`, `--surface-3`), `--warning-text`, `--silver` sobre `--surface-alt`, `--info` sobre `--info-bg`, `--on-light-*`/`--on-dark-*` y todos los tokens gráficos `--chart-*`, `--chart-bar-1..7-*` y `--chart-series-1..10` (`>= 3.0:1`).
  7. **`CO.3b`** (`src/styles/contraste.test.ts`): extiende `CO.3` a todos los `.css` y `.tsx` de `src/` (incluyendo `pages/admin/diseno/`) prohibiendo `var(--warning)` y `var(--gold)` en `color`.
  8. **`CO.4`** (`src/styles/contraste.test.ts`): fuente única de colores bancarios en `banks.ts` (cero `[data-bank=...]` duplicados en CSS) y contrastes AA clave.
  9. **`CO.5`** (`src/styles/contraste.test.ts`): placeholders WCAG (`::placeholder` sin `var(--border)` ni `opacity < 0.75`) y guardas de contraste en `ColorPicker`/metas.
  10. **`CO.6`** (`src/styles/contraste.test.ts`): placas de logos (`--logo-plate-bg` + `--logo-plate-border`), cero `filter: invert(...)`, cero `#171F2E`, cero `#000000` en superficies y contraste integral *Tinta Nocturna y Plata*.
  11. **`CO.7`** (`src/styles/contraste.test.ts`): paridad `:root`/dark en `src/index.css`, cero tokens muertos (100% con consumidor vivo en `src/`) y cero reintroducción de los 7 aliases y 11 tokens retirados.
  12. **`CO.8`** (`src/styles/contraste.test.ts`): política única de superficies elevadas (`Modal` en `--surface-modal`; popovers, dropdowns, tooltips y Sileo en `--surface-elevated`).

---

## 27. Agrupación Gestalt, Escala Rítmica, *One Margin*, *Equal Padding*, *Thumb Room* y Regla `R43` (13/12/2026)

### 27.1 Escala Rítmica Única y Cero Valores Arbitrarios (`R08` y `R43.1`)
- **Escala oficial única (`tokens.css`):** Toda separación (`gap`, `row-gap`, `column-gap`, `padding*` y `margin*`) deriva de los tokens `--space-*` o pertenece estrictamente al conjunto `{0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48}` (incluyendo `--space-5xl: 48px` y `--container-px-*` centralizados en `tokens.css`).
- **Endurecimiento de `R08`:** Captura tanto enteros como decimales (`(\d+(?:\.\d+)?)px`) en `gap`, `row-gap` y `column-gap`, impidiendo escapes como `4.4px` o `3.4px`.
- **Prohibición en `padding*` y `margin*` (`R43.1`):** Ningún CSS bajo `src/` (excluyendo `tokens.css`, `elevation.css`, `sileo.css`, `SegmentedControl.module.css`, `BalanceCard.module.css` y `WppChatMockup.module.css`) puede declarar literales `px` fuera de la escala permitida (fuera de fallbacks dentro de `var(...)`), salvo que la declaración o regla justifique la compensación geométrica con `/* space-ok: <motivo de al menos 15 caracteres> */`.
- **Cero variables fantasma:** Queda prohibido referenciar custom properties inexistentes (`--spacing-xs`, `--spacing-sm`, `--spacing-md`, `--radius-sm`, `--radius-md`, `--radius`); custodiado por `ET.2` en `src/styles/espaciadoTipografia.test.ts`.

### 27.2 Proximidad Gestalt y Refuerzo en Modales (`R43.3`)
- **Ley de Proximidad (razón `>= 2:1`):** La distancia entre bloques/preguntas independientes (`--modal-block-gap`: `18px–24px` fluido) debe ser al menos el doble que la distancia intra-grupo etiqueta-control (`--modal-label-gap`: `8px`) y claramente superior a la distancia entre campos hermanos (`--modal-field-gap`: `12px`).
- **Separación estricta de bloques (`R43.3`):** En archivos `.tsx` con `<Modal`, queda prohibido:
  1. Mezclar `.formField` y `data-modal-block` en el mismo elemento JSX (evita la colisión de especificidad entre `--modal-label-gap` y `--modal-field-gap`).
  2. Envolver simultáneamente dentro de un mismo `data-modal-block` dos secciones interactivas independientes (por ejemplo, `<SegmentedControl` + `[data-modal-carousel]`, o `>= 2` `[data-modal-carousel]` activos a la vez).

### 27.3 Alineación en Eje Único (*One Margin*) y Relleno Simétrico (*Equal Padding*)
- **One Margin:** Dentro de modales (`--modal-pad-x: 20px`), drawers y tarjetas hermanas de una misma vista (`DashboardPage`, `PageSummaryBar`, `TarjetaSummary`, `NotificacionesDrawer`, `MobileMoreSheet`, `PresupuestoModal`), encabezados, listas y controles comparten un único eje vertical de inicio sin paddings laterales anidados que desplacen los ítems hacia adentro.
- **Equal Padding:** Las tarjetas y contenedores principales aplican rellenos simétricos en escala (`var(--space-lg)` = `16px` o `var(--space-xl)` = `20px`), evitando asimetrías arbitrarias (`16px 18px`, `14px 16px`, `10px 14px`) y dobles cajas con padding redundante. En filas de ancho completo de escritorio, se preserva la conexión visual entre concepto y monto mediante separación controlada y divisores sutiles.

### 27.4 Interlineado Jerárquico (`--leading-*` y `R43.2`)
- **Prohibición de `line-height` en `px` fijos (`R43.2`):** Ningún selector de `src/**/*.css` puede declarar `line-height` en píxeles (`15px`, `56px`, etc.), ya que rompe el escalado `rem` en `1920px`/`2560px` y el zoom de accesibilidad del navegador.
- **Títulos y cifras grandes (`font-size >= 18px` / `1.125rem`):** Todo selector de texto con `font-size >= 18px` (salvo íconos, flechas, cierres, puntos o spinners) debe declarar un `line-height` explícito (`var(--leading-none)`, `var(--leading-tight)` o `var(--leading-snug)`), evitando heredar `1.5` de `body`.
- **Legibilidad de párrafos, avisos y bajadas:** Los selectores descriptivos (`*Desc`, `*Subtitle`, `*Notice`, `*Hint`, `*Disclaimer`, `*Explanation`, excluyendo títulos y labels) requieren `line-height >= 1.35` (`var(--leading-normal)` = `1.45` o `var(--leading-relaxed)` = `1.6`).

### 27.5 Aire Táctil (*Thumb Room >= 8px* — `R43.4`)
- **Separación mínima entre controles interactivos:** Todo contenedor de controles clicables o táctiles consecutivos (`*Actions`, `*Chips*`, `*Presets*`, `*FilterGroup`, `*Stepper*`, `*ItemsList`, `*AccountsList`, `*PlanGrid`, `*MobileMenu`, `*CatList`, `*MovsList`, `*SheetActionsList`, `*HeaderActions`, `*TopNavTrack`) debe mantener `gap`, `row-gap` y `column-gap >= 8px` (`var(--space-sm)` o superior) para prevenir toques accidentales en móvil y tablet.
- **Excepciones:** `SegmentedControl.module.css`, `BalanceCard.module.css`, `WppChatMockup.module.css` y reglas justificadas con comentario explícito `/* thumb-ok: <motivo de al menos 15 caracteres> */` (por ejemplo, separación interna ícono-texto dentro de un mismo botón).

### 27.6 Candados Automáticos y Hook `pre-push`
- **Regla `R43 = 0` y `R08 = 0`:** Registrados con línea base `0` en `scripts/design-rules-baseline.json` y validados en cada corrida de `npm run audit:rules` / `npm run lint`.
- **Suite unitaria `src/styles/espaciadoTipografia.test.ts` (`ET.1`–`ET.4`):** Valida `--space-5xl` + los 5 tokens `--leading-*`, ausencia total de variables fantasma, presencia de los 4 candados en `scripts/install-hooks.mjs` y cumplimiento de `R43 === 0` y `R08 === 0`.
- **Cuatro candados bloqueantes en `pre-push` (`scripts/install-hooks.mjs`):** `npm run audit:rules`, `npm run audit:elevation`, `npm run audit:modales` y `npm run audit:avisos`.

---

## 28. Sistema Unificado de Formularios, Inputs y Validación (Regla `R44` — 13/12/2026)

### 28.1 Primitivas Canónicas de Entrada (`@/components/ui`)
- **Familia completa unificada:** Todo campo, selector, interruptor o área de texto en producción utiliza las primitivas canónicas de `src/components/ui/`:
  - `Field` (campo etiquetado completo con `useId()`, `forwardRef`, `onBlur`, `aria-invalid`, `aria-describedby`, `role="alert"` + `<AlertCircle aria-hidden="true" />` y slot de feedback estable anti-CLS).
  - `Input` (control de texto/búsqueda reutilizable con `useId()`, `forwardRef`, `icon`, `rightSlot`, `error`, `size="sm" | "md"`).
  - `MontoInput` (entrada monetaria con `useId()`, `parsearMontoPegado` compatible con formato argentino `"1.234,56"` e inglés `"1234.56"`, restricción estricta de `allowDecimals={false}`, tope de 2 decimales y `role="alert"`).
  - `SelectInput` y `PhoneCountrySelect` (selectores portaleados con `useId()`, `aria-haspopup="listbox"`, `aria-expanded`, `role="listbox"`, `role="option"`, `aria-selected`, teclado completo `ArrowUp`/`ArrowDown`/`Home`/`End`/`Escape` y prohibición universal de `<select>` nativo vía `R34 = 0` en todo `src/**/*.tsx` fuera de `pages/admin/diseno/**`).
  - `DateInput`, `TimeInput`, `ColorPicker` y `CategoriaBuscador` (todos vinculados automáticamente por `useId()`, sin controles interactivos anidados dentro de `role="button"`).
  - `Switch` (`role="switch"`, área táctil `>= 44×44px` vía `::before`), `Checkbox` (input nativo vinculado por `useId()` con área táctil `>= 44×44px` vía `::before`) y `Textarea` (`useId()`, `aria-invalid`, `aria-describedby` y `role="alert"`).
- **Excepciones permanentes intocables:** `BalanceCard.*` y `SegmentedControl.*` conservan su diseño y marcado intactos.

### 28.2 Tokens Obligatorios y Contraste WCAG 2.2 AA (1.4.11 `>= 3.0:1`)
- **Geometría unificada (`src/styles/tokens.css`):** `--control-h` (`44px`, `--control-h-sm: 36px`), `--control-radius` (`12px`), `--control-pad-x` (`14px`), `--control-font` (`15px`, `--control-font-mobile: 16px` para evitar auto-zoom iOS), `--modal-label-gap` (`8px`).
- **Bordes y estados con contraste verificado (`AC.11` en `src/styles/accesibilidad.test.ts`):**
  - `--border-control` (`>= 3.0:1` Light y Dark sobre `--surface`, `--surface-2`, `--surface-alt` y `--page`): obligatorio en reposo para todo input, textarea, campo o trigger. Prohibido rebajarlo a `var(--border)` o `var(--surface-alt)` (salvo comentario `/* border-ok: <motivo >= 15 chars> */`) y prohibido sobreescribir `border-color` sobre `input[data-field-input]` en layouts (`AuthLayout.module.css`).
  - `--elevation-focus-error` (`>= 3.0:1` sobre `--surface` y `--surface-2` en Light y Dark): anillo de foco en estado de error.
  - `--switch-track` (`>= 3.0:1` sobre `--surface` y `--surface-2` en Light y Dark): pista de `Switch` en reposo apagado.
  - Placeholders en `--text-3` (`>= 4.5:1` WCAG 1.4.3, incluido `MontoInput`).
  - Prohibido referenciar variables CSS fantasma sin fallback como `--border-strong`.

### 28.3 Contratos de Accesibilidad WCAG 2.2 AA y Autenticación (3.3.8)
- **Etiquetas y nombres accesibles (`R44.1`):** Todo `<label>` declara `htmlFor` o envuelve exactamente un único control etiquetable (`<input>`, `<textarea>`, `<select>`); prohibido envolver múltiples controles interactivos o compuestos (como `CategoriaSelector`) dentro de `<label>`. Todo `<input>` (salvo `hidden`/`file`) y `<textarea>` tiene nombre accesible explícito (`<label htmlFor>`, `<label>` envolvente, `aria-label` o `aria-labelledby`). Para grupos de opciones sin control único se usa `<fieldset><legend>` o `role="group" aria-labelledby`.
- **Errores, ARIA y contraseñas (`R44.2`):**
  - **WCAG 3.3.8 (Autenticación accesible):** Prohibido `onPaste` con `preventDefault()` en campos de contraseña; todo `<input type="password">` o `<Field>` de contraseña declara `autoComplete="current-password"` o `"new-password"`.
  - **WCAG 2.1.1 (Teclado):** Prohibido `tabIndex={-1}` en botones de visibilidad de contraseña o acciones de campo dentro de formularios.
  - **Errores vinculados:** Todo `<input>` / `<textarea>` con `aria-invalid` declara `aria-describedby` hacia el mensaje con `role="alert"` e ícono `<AlertCircle aria-hidden="true" />` (nunca solo color).
  - **Sin anidamiento interactivo:** Prohibido anidar `<input>` dentro de cualquier `role="button"`, y prohibido `<button>`/`<IconButton>` dentro de `role="button"` en formularios o controles de `components/ui/**`.
  - **Roles ARIA nombrados:** Todo `role="switch"`, `role="checkbox"`, `role="listbox"` o `role="radiogroup"` sin texto interno directo declara `aria-label` o `aria-labelledby` (única exención permanente: `BalanceCard.tsx` por norma).

### 28.4 Teclados Móviles, `noValidate`, Doble Envío y `erroresPorCampo()`
- **Teclados adaptativos (`R44.3`):** Todo `<input type="number">` declara `inputMode="decimal"` o `"numeric"`; todo buscador (`type="search"` o `placeholder`/`aria-label` con `/buscar|search/i`) declara `enterKeyHint="search"` y `autoComplete="off"`; campos de datos usan `autoComplete` semántico (`given-name`, `family-name`, `email`, `one-time-code`, `current-password`/`new-password`) y `enterKeyHint` (`next`/`done`).
- **Validación unificada (`noValidate` + *reward early, punish late*):** Todo `<form>` que contenga descendientes con `required`, `min`, `max`, `pattern`, `type="email"` o `type="number"` declara `noValidate` para evitar tooltips nativos del navegador fuera de `REGLAS_TEXTOS_WEB.md`. La validación valida al salir del campo (`onBlur`) y revalida/limpia en `onChange` una vez mostrado el error.
- **Guarda anti-doble envío (`R44.4`):** Dado que `<Button loading>` preserva el foco manteniendo `disabled={false}`, todo `<form onSubmit={handler}>` en archivos con estado de carga (`loading`, `isSubmitting`, `isSaving`, `saving`, `reenvioLoading`) incluye una guarda temprana `if (...loading...) return` en el handler o en `onSubmit` (salvo `/* submit-ok: <motivo >= 15 chars> */`).
- **Errores de servidor por campo:** Los formularios conectados al backend mapean respuestas 422 mediante `erroresPorCampo()` y mueven el foco con `enfocarPrimerError()` (`src/utils/erroresCampo.ts`).

### 28.5 Candados Automáticos (`R44 = 0`, `R34 = 0`, `formulariosInputs.test.ts` y `AC.11`)
- **Reglas `R44 = 0` y `R34 = 0`:** Implementadas en `scripts/audit-design-rules.mjs` (AST TypeScript + Parser CSS) con línea base `0` en `scripts/design-rules-baseline.json`, bloqueantes en `npm run lint` y en el hook `pre-push`.
- **Suite unitaria `src/styles/formulariosInputs.test.ts` (`FI.1`–`FI.6`):** Verifica `useId()` en los 7 controles `ui/`, contrato ARIA de `Field.tsx`, contrato `listbox`/`option` de `SelectInput.tsx` y `PhoneCountrySelect.tsx`, casos unitarios de `parsearMontoPegado`, integridad de `AuthLayout.module.css` sobre `input[data-field-input]` y cumplimiento de `R44 === 0` y `R34 === 0`.
- **Contraste WCAG 1.4.11 (`AC.11` en `src/styles/accesibilidad.test.ts`):** Valida matemáticamente `>= 3.0:1` de `--border-control`, `--focus-ring`, `--elevation-focus-error` y `--switch-track` en Light y Dark Mode.

---

## 29. Estados de Carga, Vacíos, Errores Recuperables y Feedback Asíncrono (Prioridad 2 — 18/12/2026)

### 29.1 Estados Vacíos (`ui/EmptyState`)
- **Componente obligatorio:** Todo estado vacío de página, tarjeta, modal o resultado de búsqueda/filtro usa `<EmptyState>` (`src/components/ui/EmptyState/EmptyState.tsx`) en variante `card` (por defecto) o `compact` (tarjetas internas, modales y drawers). Quedan prohibidos los estados vacíos ad-hoc con paddings `>= 48px`, bordes `dashed` o CSS muerto local.
- **Botones CTA y montaje limpio:** Ambos botones CTA de `EmptyState` (primario y secundario) usan `shape="pill"`. El contenedor `.actions` solo se monta cuando existe etiqueta y callback efectivo (`actionLabel && onActionClick` o `secondaryActionLabel && onSecondaryActionClick`).
- **Anti-aplastamiento móvil:** `.compact .iconWrapper` declara `flex-shrink: 0` para preservar sus `42×42px` en celulares angostos (`320px–375px`).
- **CTAs de limpieza obligatorias:** Todo estado vacío originado por búsqueda o filtros activos incluye una acción clara (`"Limpiar filtros"` o `"Limpiar búsqueda"`) que restablece el estado de filtrado.

### 29.2 Estados de Error Recuperables (`ui/ErrorState`)
- **Cero falsos estados vacíos:** Ante fallos de red o errores 5xx sin datos cargados, las pantallas financieras y tarjetas de análisis nunca caen al estado vacío de "primera vez": guardan el error (`loadError`) y renderizan `<ErrorState>` (`src/components/ui/ErrorState/ErrorState.tsx`) con botón `"Reintentar"` (`shape="pill"`).
- **Cancelaciones limpias:** Los bloques `catch` de peticiones cancelables filtran `isRequestCanceled(err)` antes de mostrar error o disparar `sileo.error`.

### 29.3 Skeletons y Cero CLS (`ui/Skeleton`)
- **Geometría fiel sin CLS (58 pantallas/bloques verificados 1:1):** Todo estado de carga inicial usa primitivas centralizadas en `src/components/ui/Skeleton/` (`Skeleton.tsx`, `SkeletonModulos.tsx` con `InsightsCardSkeleton`, `PresionFuturaSkeleton` e `InformeVisorSkeleton`, y `SkeletonAdmin.tsx`), espejando la estructura real del contenido por rango (`celular`, `tablet`, `escritorio`) para evitar saltos de layout:
  - `SummaryBarSkeleton` con columnas dinámicas vía `--summary-cols` según `items` y `.summaryBarMobileCard` alineado a `.mobileSummaryCard` (`20px`, `var(--space-lg)`, `--elevation-sm`), usado en `Billeteras`, `Presupuestos`, `Metas`, `Transacciones`, `Suscripciones` y `NumerosPrincipales`.
  - `CardsGridSkeleton` en 2 columnas en Tablet (`768px–1023.98px`), 3 en Escritorio (`>= 1024px`), variante `overlap` en móvil y `columns={1}` para secciones de columna única.
  - `GoalsSkeleton`, `PresupuestosSkeleton`, `BilleteraDetalleSkeleton`, `TarjetaSummarySkeleton` y `OnboardingSkeleton` alineados 1:1 al layout real mobile/tablet/desktop.
  - Nunca mostrar el estado vacío full-bleed durante `loading` sin datos previos (`SuscripcionesPage`), ni retornar `null` o texto plano `"Cargando..."` en secciones con altura estructural (`ConsejoCard` entra con `<Collapsible>` sin salto brusco).
- **Regla anti-overflow 320px en skeletons:** Quedan prohibidos los anchos fijos `> 100px` tanto en CSS (`width: Npx`) como en props JSX (`width={N}` / `width="Npx"`) dentro de `Skeleton.tsx`, `SkeletonModulos.tsx` y `SkeletonAdmin.tsx`; usar porcentajes relativos con `maxWidth` o layouts fluidos.
- **Entrada suave y contraste Dark Mode:** La salida de skeleton hacia contenido real usa `argentumContentIn` (`var(--motion-content) var(--ease-out)` con `animation: none` en `prefers-reduced-motion: reduce`), y el shimmer de `Skeleton.module.css` mantiene paridad dual `.dark` + `[data-theme="dark"]` iluminando hacia `--surface-3`.

### 29.4 Anti Doble Envío y Bloqueo de Cierre en Modales
- **Guarda en toda mutación y descarga:** Tanto `<form onSubmit>` (`R44.4`) como handlers `onClick` asíncronos (exportaciones, pagos, toggles de fila/tarjeta y descargas) mantienen estado `loading`/por-ítem y guarda temprana `if (loading) return` para evitar doble envío o doble tap.
- **Bloqueo de cierre en curso:** Todo `<Modal>` con mutación activa pasa `closeOnOverlayClick={!loading}` y `closeOnEscape={!loading}` para impedir cierres accidentales antes de completar la operación.

### 29.5 Candados Automáticos
- `src/components/ui/EmptyState/EmptyState.test.ts`: blinda `shape="pill"`, montaje condicional de `.actions`, `flex-shrink: 0` en `.compact .iconWrapper`, ausencia de CSS muerto en `NotificacionesDrawer.module.css` y migración + CTAs de limpieza en los módulos de búsqueda/filtro.
- `src/utils/skeletonsResponsive.test.ts`: blinda geometría responsive, `SummaryBarSkeleton`, shimmer Dark Mode y ausencia de skeletons ad-hoc.
- `src/components/ui/Modal/alturaModales.test.ts` y `npm run audit:avisos`: garantizan altura natural de modales y cumplimiento de `REGLAS_TEXTOS_WEB.md` / `catalogo-avisos.json`.

---

## 30. Sistema Unificado de Motion y Micro-interacciones (Prioridad 3 — 19/12/2026)

### 30.1 Escala Canónica de Duraciones y Curvas (`src/styles/tokens.css`)
- **Fuente única de verdad:** Toda duración (`transition*` / `animation*`) y curva de temporización en `src/**/*.css` (excluyendo `tokens.css`, `BalanceCard.module.css` y `SegmentedControl.module.css`) consume exclusivamente los tokens oficiales de `src/styles/tokens.css`:
  - `--motion-instant` (`100ms`): press `:active` y respuesta táctil inmediata.
  - `--motion-popover-exit` (`130ms`): cierre de popovers y menús flotantes.
  - `--motion-fast` (`150ms`): hover, switch, micro-fades y transiciones cortas.
  - `--motion-popover` (`180ms`): apertura de popovers, pulso de checkbox y chevron de perfil.
  - `--motion-exit` (`180ms`): alias semántico para cierre de modal desktop y salidas rápidas.
  - `--motion-content` (`200ms`): entrada post-skeleton (`argentumContentIn`), cierre de bottom sheet móvil y errores inline.
  - `--motion-base` (`220ms`): `RouteTransition`, logout, `StepTransition`, `Collapsible`, Sileo, Checkbox draw y `SinConexion`.
  - `--motion-modal` (`240ms`): apertura de modal desktop y entrada de cards.
  - `--motion-shell` (`260ms`): entrada de shell Auth <-> App (`argentumShellEnter`) y píldora de navegación.
  - `--motion-sheet` (`300ms`): apertura de bottom sheets móviles y barras de progreso GPU.
  - `--motion-chart` (`380ms`): animaciones de gráficos Recharts (`CHART_ANIMATION_DURATION`).
- **Curvas sin rebote (`R06 = 0`):**
  - `--ease-out`: `cubic-bezier(0.16, 1, 0.3, 1)` — curva principal para entradas y salidas.
  - `--ease-move`: `cubic-bezier(0.2, 0.8, 0.2, 1)` — deslizamientos en pantalla (tabs, switch, acordeones, barras).
  - `linear`: permitido únicamente en animaciones de rotación/bucle continuo (`infinite`, ej. `argentumSpin`).
- **Excepciones técnicas legítimas:** `0s`/`0ms`/`0.01ms` (resets y `prefers-reduced-motion`), `5000s` (hack autofill en `index.css`), y ciclos ambientales/decorativos continuos (`infinite`, shimmer `Skeleton`, estrellas `AuthLayout`, `LunarLoading`, `ChartLoadingState`, `DebitoEnDolares`, `WppChatMockup`, flip 3D `0.45s` de `TarjetaCard`) marcados explícitamente con `/* motion-ok: <motivo >= 15 chars> */`.

### 30.2 Primitivas Obligatorias de Motion
- **`useAnimatedPresence` (`src/hooks/useAnimatedPresence.ts`) y `motionTimings.ts` (`src/utils/motionTimings.ts`):** Obligatorios para evitar cierres en seco en `Modal` (desktop y bottom sheet), drawers, popovers y menús flotantes (`argentumPopoverIn` / `argentumPopoverOut`).
- **Swipe-to-dismiss en modales móviles (`Modal.tsx`):** Las hojas inferiores en `<= 767.98px` soportan arrastre vertical con seguimiento 1:1 en GPU (`translateY`) y cierre suave sincronizado con `--motion-content`.
- **`<StepTransition>` (`src/components/ui/StepTransition/StepTransition.tsx`):** Transición direccional horizontal única para todos los wizards y flujos multipaso (onboarding, modales de billeteras/tarjetas/presupuestos/metas/suscripciones/transferencias, herramientas e importación).
- **`<Collapsible>` (`src/components/ui/Collapsible/Collapsible.tsx`):** Acordeón GPU basado en `grid-template-rows: 0fr <-> 1fr` + `opacity` para todo contenido desplegable o sección avanzada (cero cierres en seco ni `max-height`/`slideDown` ad-hoc).
- **`haptics.ts` (`src/utils/haptics.ts`):** Respuesta háptica discreta centralizada para `WheelPicker`, `Switch`, navegación móvil y acciones táctiles clave.
- **`chartMotion.ts` (`src/utils/chartMotion.ts`):** Exporta `CHART_ANIMATION_DURATION` (`380`), `CHART_ANIMATION_EASING` (`'ease-out'`) y `usePrefersReducedMotion()`. Obligatorio en los 5 gráficos Recharts (`ComparativaCiclosCard`, `DesgloseCategoriasCard`, `EvolucionCiclosCard`, `ProyeccionCuotasCard`, `DetalleCuotasChart`) pasando `isAnimationActive={!prefersReducedMotion}`.

### 30.3 Keyframes Globales Canónicos (`src/index.css`)
- Todos los keyframes transversales viven centralizados en `src/index.css`: `argentumPopoverIn`, `argentumPopoverInUp`, `argentumPopoverOut`, `argentumPopoverOutUp`, `argentumShellEnter`, `argentumShake`, `argentumErrorIn`, `argentumContentIn` (y clase utilitaria `.argentum-content-in`), `argentumSearchIn`, `argentumSpin`, `argentumSwapIn` y `argentumGoalComplete`.
- Quedan prohibidos los `@keyframes` duplicados entre archivos `.css` (fuera de `BalanceCard.module.css`), los `@keyframes` huérfanos/muertos con 0 referencias en `src/`, y las reglas globales de `scale(...)` sobre `button svg`.
- La View Transition radial de cambio de tema (`::view-transition-new(root)` en `ThemeProvider.tsx`) se mantiene intacta.

### 30.4 Propiedades Prohibidas y `prefers-reduced-motion` Obligatorio
- **Solo GPU y pintura controlada:** Prohibido animar propiedades de layout (`width`, `min-width`, `max-width`, `height`, `min-height`, `max-height`, `margin*`, `padding*`, `top`, `left`, `right`, `bottom`, `background-position`) y propiedades discretas (`font-weight`) en `transition` o `@keyframes`. Permitido por decisión de diseño: `transform`, `opacity`, `color`, `background-color`, `border-color`, `box-shadow` (entre tokens `--elevation-*`), `grid-template-rows` (`<Collapsible>`), `stroke-dashoffset`, `outline-color`, `fill`, `stroke`.
- **Accesibilidad (`prefers-reduced-motion: reduce`):** `src/index.css` declara `scroll-behavior: auto` y red de seguridad global (`0.01ms`), y **el 100% de los archivos `.css`** con `transition:` o `animation:` (fuera de `BalanceCard.module.css`, `SegmentedControl.module.css` y `tokens.css`) incluye su bloque `@media (prefers-reduced-motion: reduce)` cubriendo `transition` y/o `animation` sin agregar `!important` nuevos.

### 30.5 Candados Automáticos (`R45`–`R47` y `src/styles/motion.test.ts`)
- **`R45 = 0`:** Bloquea duraciones y curvas literales en `transition*` / `animation*` fuera de tokens `--motion-*` / `--ease-*` y excepciones explícitas.
- **`R46 = 0`:** Bloquea animaciones de propiedades de layout y `font-weight` en `transition*` y `@keyframes`.
- **`R47 = 0`:** Bloquea `@keyframes` duplicados entre archivos, `@keyframes` muertos y archivos `.css` con motion sin cobertura completa de `prefers-reduced-motion: reduce`.
- **Suite unitaria `src/styles/motion.test.ts` (`MT.1`–`MT.5`):** Blinda los 11 tokens `--motion-*` + 2 curvas sin rebote, los 9 keyframes canónicos + `scroll-behavior: auto` + ausencia de `scale()` global sobre `button svg`, existencia de primitivas y uso de `useAnimatedPresence` en `Modal.tsx`, adopción de `chartMotion` en los 5 gráficos Recharts, y cumplimiento de `R45 = R46 = R47 = R06 = R29 = R30 = 0` con baseline en `0`.
