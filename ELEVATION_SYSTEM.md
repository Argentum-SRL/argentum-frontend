# SISTEMA GLOBAL DE ELEVACIÓN Y PROFUNDIDAD — ARGENTUM

> **Aviso Importante:** Ante cualquier diferencia manda [DISENO_UNIFICADO.md](./DISENO_UNIFICADO.md).

> **Principio Fundamental:**  
> **"SHADOW IS HIERARCHY, NOT DECORATION."**  
> Una sombra en Argentum no existe para embellecer un componente ni para dibujar un borde difuso. Existe con un único propósito semántico: **comunicar visual y físicamente qué superficie se encuentra por encima de otra en el eje Z**.

---

## 1. CONCEPTOS FUNDAMENTALES

### ¿Qué significa Elevation?
La elevación representa la distancia percibida en el eje Z entre una superficie y su plano contenedor inmediatamente inferior. A mayor elevación:
* El desplazamiento vertical de la sombra directa (*key shadow*) aumenta de manera sutil.
* El desenfoque (*blur*) se expande suavemente.
* La dispersión (*spread*) se mantiene negativa (`-1px` a `-6px`) para evitar que la sombra ensucie elementos adyacentes.
* La sombra ambiental (*ambient cushion*) envuelve la superficie simulando la dispersión de luz del entorno sin producir manchas oscuras.

### La Pregunta Rectora
> **"¿Qué elemento está físicamente por encima de cuál?"**  
> Si un elemento está al mismo nivel que su contenedor o sus hermanos, **no lleva sombra** (`--elevation-none`).  
> Si un elemento se despliega, despega o superpone sobre otro, recibe el token correspondiente a su altura en el eje Z.

---

## 2. ESCALA SEMÁNTICA GLOBAL DE TOKENS

Todos los tokens de elevación están centralizados y controlados en [elevation.css](./src/styles/elevation.css).

```css
:root {
  /* Tinte azul noche (#0D192D) para un despegue ambiental armónico y suave */
  --shadow-color-rgb: 13, 25, 45;

  --elevation-none:                   none;
  --elevation-xs:                     0 1px 2px rgba(var(--shadow-color-rgb), 0.04), 0 1px 1px rgba(var(--shadow-color-rgb), 0.02);
  --elevation-sm:                     0 2px 6px -1px rgba(var(--shadow-color-rgb), 0.06), 0 1px 3px rgba(var(--shadow-color-rgb), 0.03);
  --elevation-md:                     0 6px 16px -3px rgba(var(--shadow-color-rgb), 0.09), 0 2px 6px -1px rgba(var(--shadow-color-rgb), 0.04);
  --elevation-lg:                     0 14px 32px -6px rgba(var(--shadow-color-rgb), 0.12), 0 4px 12px -2px rgba(var(--shadow-color-rgb), 0.05);
  --elevation-xl:                     0 22px 44px -8px rgba(var(--shadow-color-rgb), 0.15), 0 8px 18px -3px rgba(var(--shadow-color-rgb), 0.06);
  --elevation-sheet:                  0 -10px 28px -6px rgba(var(--shadow-color-rgb), 0.12), 0 -2px 8px -2px rgba(var(--shadow-color-rgb), 0.04);

  /* Selección contextual de tarjetas, carruseles y cápsula */
  --elevation-selection:              0 10px 24px -3px rgba(var(--shadow-color-rgb), 0.22), 0 4px 8px -1px rgba(var(--shadow-color-rgb), 0.10);
  --elevation-selection-modal:        0 12px 26px -3px rgba(var(--shadow-color-rgb), 0.24), 0 4px 8px -1px rgba(var(--shadow-color-rgb), 0.12);
  --elevation-selection-carousel:     0 6px 12px -3px rgba(var(--shadow-color-rgb), 0.22);
  --elevation-pill:                   0 2px 6px -1px rgba(var(--shadow-color-rgb), 0.14), 0 1px 2px rgba(var(--shadow-color-rgb), 0.08);

  /* Navegación flotante */
  --elevation-floating-nav:           0 12px 32px -6px rgba(var(--shadow-color-rgb), 0.14), 0 2px 8px -2px rgba(var(--shadow-color-rgb), 0.06);
  --elevation-floating-pill:          0 2px 8px -1px rgba(var(--shadow-color-rgb), 0.24), 0 1px 2px rgba(var(--shadow-color-rgb), 0.12);
  --elevation-floating-pill-dragging: 0 6px 16px -2px rgba(var(--shadow-color-rgb), 0.30), 0 2px 4px rgba(var(--shadow-color-rgb), 0.14);

  /* Filtros canónicos drop-shadow para íconos SVG/PNG (progresión monotónica xs < sm < md + contraste) */
  --drop-shadow-xs:                   drop-shadow(0 1px 2px rgba(var(--shadow-color-rgb), 0.07));
  --drop-shadow-sm:                   drop-shadow(0 2px 6px rgba(var(--shadow-color-rgb), 0.10));
  --drop-shadow-md:                   drop-shadow(0 4px 12px rgba(var(--shadow-color-rgb), 0.14));
  --drop-shadow-contrast:             drop-shadow(0 1px 2px rgba(var(--shadow-color-rgb), 0.45));

  /* Sombra SVG canónica para gráficos activos (<feDropShadow>) */
  --svg-shadow-color:                 rgb(var(--shadow-color-rgb));
  --svg-shadow-opacity:               0.14;

  /* Tokens especiales y de estado */
  --elevation-focus-error:            0 0 0 2px color-mix(in srgb, var(--error) 70%, transparent);
  --elevation-atmospheric:            0 24px 60px -12px rgba(20, 22, 29, 0.08), 0 6px 18px -4px rgba(194, 94, 46, 0.05);
}

:root.dark, :root[data-theme="dark"], .dark, [data-theme="dark"] {
  /* Dark Mode "Tinta Nocturna y Plata":
     Sombras amplias, suaves y difuminadas teñidas de tinta nocturna (rgba(2, 4, 10, ...))
     consumiendo var(--shadow-color-rgb), sin manchas negras densas ni inset blancos. */
  --shadow-color-rgb: 2, 4, 10;

  --elevation-none:                   none;
  --elevation-xs:                     0 1px 4px rgba(var(--shadow-color-rgb), 0.16), 0 1px 2px rgba(var(--shadow-color-rgb), 0.10);
  --elevation-sm:                     0 4px 16px -2px rgba(var(--shadow-color-rgb), 0.22), 0 2px 6px -1px rgba(var(--shadow-color-rgb), 0.12);
  --elevation-md:                     0 10px 28px -4px rgba(var(--shadow-color-rgb), 0.28), 0 4px 12px -2px rgba(var(--shadow-color-rgb), 0.14);
  --elevation-lg:                     0 16px 40px -6px rgba(var(--shadow-color-rgb), 0.34), 0 6px 16px -4px rgba(var(--shadow-color-rgb), 0.18);
  --elevation-xl:                     0 24px 56px -10px rgba(var(--shadow-color-rgb), 0.40), 0 10px 24px -6px rgba(var(--shadow-color-rgb), 0.20);
  --elevation-sheet:                  0 -12px 36px -6px rgba(var(--shadow-color-rgb), 0.34), 0 -4px 12px -2px rgba(var(--shadow-color-rgb), 0.16);

  /* Selección contextual y cápsula Dark Mode */
  --elevation-selection:              0 12px 32px -4px rgba(var(--shadow-color-rgb), 0.38), 0 4px 12px -2px rgba(var(--shadow-color-rgb), 0.20);
  --elevation-selection-modal:        0 14px 36px -4px rgba(var(--shadow-color-rgb), 0.42), 0 4px 14px -2px rgba(var(--shadow-color-rgb), 0.22);
  --elevation-selection-carousel:     0 6px 14px -3px rgba(var(--shadow-color-rgb), 0.34);
  --elevation-pill:                   0 2px 8px -1px rgba(var(--shadow-color-rgb), 0.28), 0 1px 3px rgba(var(--shadow-color-rgb), 0.16);

  /* Navegación flotante Dark Mode (vidrio esmerilado nocturno) */
  --elevation-floating-nav:           0 10px 28px -4px rgba(var(--shadow-color-rgb), 0.32), 0 4px 12px -2px rgba(var(--shadow-color-rgb), 0.16);
  --elevation-floating-pill:          0 2px 10px -1px rgba(var(--shadow-color-rgb), 0.28), 0 1px 3px rgba(var(--shadow-color-rgb), 0.16);
  --elevation-floating-pill-dragging: 0 8px 22px -2px rgba(var(--shadow-color-rgb), 0.38), 0 2px 8px rgba(var(--shadow-color-rgb), 0.20);

  /* Filtros canónicos drop-shadow Dark Mode (progresión monotónica xs < sm < md + contraste) */
  --drop-shadow-xs:                   drop-shadow(0 1px 2px rgba(var(--shadow-color-rgb), 0.16));
  --drop-shadow-sm:                   drop-shadow(0 2px 6px rgba(var(--shadow-color-rgb), 0.22));
  --drop-shadow-md:                   drop-shadow(0 4px 12px rgba(var(--shadow-color-rgb), 0.28));
  --drop-shadow-contrast:             drop-shadow(0 1px 2px rgba(var(--shadow-color-rgb), 0.56));

  /* Sombra SVG canónica para gráficos activos (Dark Mode — Tinta Nocturna) */
  --svg-shadow-color:                 rgb(var(--shadow-color-rgb));
  --svg-shadow-opacity:               0.28;

  --elevation-focus-error:            0 0 0 2px color-mix(in srgb, var(--error) 72%, transparent);
  --elevation-atmospheric:            0 24px 60px -10px rgba(var(--shadow-color-rgb), 0.40), 0 8px 24px -4px rgba(122, 168, 248, 0.05);
}
```

> **Alcance de carruseles (`src/styles/tokens.css`):** Los tokens estructurales de aire vertical para carruseles de selección se centralizan en `src/styles/tokens.css`: `--carousel-reach-top: 10px` y `--carousel-reach-bottom: 20px`.

---


---

## 5. REGLA FUNDAMENTAL DE CONTENCIÓN ESTRICTA (R21 Y R41)

Ningún contenedor que recorta (`overflow: hidden`, `overflow: auto`, `overflow: scroll`, `overflow: clip` o `contain: paint | strict | content`) puede cortar la sombra, el levantamiento físico (`transform: translateY(...)`, `scale(...)`) ni el anillo de foco (`focus-visible`) de sus elementos hijos.

### Especificaciones de Contención:
1. **Padding Perimetral:** El contenedor exterior debe tener un padding mayor o igual al alcance (`reach`) máximo de la elevación o levantamiento del hijo. `R21` audita tanto selectores descendientes CSS como clases planas de CSS Modules cruzadas mediante el AST TSX (incluyendo `contain: paint | strict | content`, `--elevation-selection*` y `--elevation-pill`).
2. **Carruseles de Billeteras y Tarjetas con Scroll (`[data-modal-carousel]`):**
   - Aire vertical obligatorio en `tokens.css`: `--carousel-reach-top: 10px` (cubre levantamiento `translateY(-2px)` y borde superior de sombra) y `--carousel-reach-bottom: 20px` (cubre el alcance conservador inferior de `--elevation-selection-carousel` en Light y Dark Mode).
   - Scroller (`[data-modal-carousel]`): `overflow-x: auto; overflow-y: hidden;`, `padding-top: var(--carousel-reach-top); padding-bottom: var(--carousel-reach-bottom);`, compensación vertical con margen negativo patrón (4) (`r03-ok`) y sangrado full-bleed (`padding-inline: var(--modal-pad-x); scroll-padding-inline: var(--modal-pad-x);`).
   - Pista interior (`[data-modal-carousel-track]`): reasigna `--elevation-selection-modal: var(--elevation-selection-carousel);` y mantiene `overflow: visible;`.
3. **Scrollers Horizontales de Chips, Pestañas y Vistas (`R41.2`):**
   - Todo contenedor con `overflow-x: auto | scroll` fuera de tablas (`*table*`) y `[data-modal-carousel]` debe declarar `padding-inline >= 6px` y `scroll-padding-inline` explícito (salvo comentario `/* scroll-pad-ok: <motivo> */`), y queda prohibido combinar `overflow-x: auto | scroll | hidden` con `overflow-y: visible`.
4. **Emisión Automática de Contexto Modal (`Modal.tsx`):** El componente base `Modal` emite `data-elevation-context="modal"` en su contenedor para que todo `SelectableSurface` anidado herede automáticamente `--elevation-selection-modal` sin requerir prop manual. En grillas/selectores compactos dentro de modales (`.catGrid`, `.redGrid`, `.colorSwatchesGrid`), usar `--elevation-selection-carousel` sin `scale()` para evitar recortes laterales.
5. **Prohibición Absoluta de Márgenes Negativos Arbitrarios:** Se prohíbe el uso de márgenes negativos (`margin: -...`) para compensar recortes de contenedor fuera de los 4 patrones documentados con comentario `/* r03-ok: ... */` (custodiado por R03 = 0).

## 3. JERARQUÍA ESPACIAL Y CONTEXTO

La elevación es estrictamente contextual y respeta la jerarquía espacial de la interfaz:

```
Página / Canvas (Nivel 0)
└── Card / Contenedor (Nivel 1 o 2: --elevation-none / --elevation-sm)
    └── Elemento Interno en Reposo (Nivel 0: --elevation-none)
    └── Elemento Seleccionado en Página (Nivel SEL: --elevation-selection)
        └── Dropdown / Popover / Menú (Nivel 3: --elevation-md)
            └── Modal / Diálogo / Drawer (Nivel 4: --elevation-lg)
                └── Elemento Interno en Modal (Nivel 0: --elevation-none)
                └── Tarjeta Seleccionada dentro de Modal (Nivel SEL-MODAL: --elevation-selection-modal)
                    └── Notificación Flotante Crítica / Toast / FAB (Nivel 5: --elevation-xl)
```

### Regla de Oro contra la Contaminación Visual
**Un elemento interno nunca debe competir visualmente con el contenedor que está por encima de él.**
* ❌ Evitar: `elemento pequeño + sombra grande dentro de card + sombra dentro de modal + sombra sobre fondo`.
* ✅ Aplicar: Los hijos dentro de un modal o card tienen `box-shadow: var(--elevation-none)`. Solo cuando un hijo adquiere un rol activo o seleccionado adquiere un sutil despegue (`--elevation-xs` o `--elevation-selection-modal`).

---

## 4. MATRIZ DE APLICACIÓN POR COMPONENTE

| Nivel | Token | Desplazamiento & Blur | Componentes & Usos Autorizados |
| :--- | :--- | :--- | :--- |
| **0** | `--elevation-none` | `0px` | Superficies planas o contenidas: celdas de tabla, listas de transacciones, inputs en reposo, filas de configuración, badges, elementos anidados dentro de cards o modales. |
| **1** | `--elevation-xs` | `1px / 2px` | Micro-despegue: micro-hover de filas interactivas, thumbs de switches/toggles, botones primarios en reposo. |
| **2** | `--elevation-sm` | `2px / 6px` | Baja elevación: Cards principales en reposo (`DashboardCard`, `GoalCard`, `BudgetCard`, `SuscripcionCard`, `BilleteraCard`), botones primarios en hover. |
| **3** | `--elevation-md` | `6px / 16px` | Media elevación: menús contextuales, desplegables (`SelectInput`), filtros flotantes (`FilterPopover`), calendarios emergentes (`DateInput`), tooltips de gráficos. |
| **4** | `--elevation-lg` | `14px / 32px` | Alta elevación: ventanas modales (`Modal`), paneles laterales deslizables (`Drawer`), paneles principales sobre fondo atmosférico (`AuthLayout`, `OnboardingPage`, `CrearPasswordBloqueo`). |
| **4-S** | `--elevation-sheet` | `-10px / 28px` | Láminas móviles inferiores (`Modal variant="sheet"` y modales en `<= 767.98px`): proyecta sombra hacia arriba contra el telón de fondo. |
| **5** | `--elevation-xl` | `22px / 44px` | Máxima elevación: alertas flotantes globales (`Sileo Toast`), docks de control flotantes fijos y elementos top-layer. |
| **PILL** | `--elevation-pill` | `2px / 6px` (Dark `8px`) | Píldora activa del selector cápsula oficial (`SegmentedControl`). |
| **SEL** | `--elevation-selection` | `10px / 24px` | Selección física en páginas: tarjeta de método de pago, opción de moneda o cotización en vista estándar. |
| **SEL-M** | `--elevation-selection-modal` | `12px / 26px` | Selección física dentro de modales (heredada automáticamente mediante `data-elevation-context="modal"` en `Modal.tsx`). |
| **SEL-C** | `--elevation-selection-carousel` | `6px / 12px` (alcance `20px`) | Selección física contenida en carruseles y grillas de modales (`--carousel-reach-top: 10px`, `--carousel-reach-bottom: 20px`). |

---

## 5. BOTONES Y CONTROLES (INGRESO / EGRESO, TABS, ACCIONES)

### Estados de Interacción:
* **DEFAULT:**
  * Superficie estable.
  * Botones estándar o planos: `box-shadow: var(--elevation-none)`.
  * Botones primarios destacados: `box-shadow: var(--elevation-xs)`.
* **HOVER:**
  * Micro-elevación física sutil: `transform: translateY(-1px); box-shadow: var(--elevation-sm);`.
  * En dispositivos táctiles (mobile) el hover no es vinculante.
* **ACTIVE / PRESSED:**
  * Compresión táctil instantánea: `transform: translateY(0); box-shadow: var(--elevation-xs);` o `--elevation-none`.
* **SELECTED (ej. Selector Cápsula / SegmentedControl):**
  * La opción activa actúa como pastilla física despegada:
  * `box-shadow: var(--elevation-pill); transform: none;`.
  * La profundidad se transmite por elevación (`--elevation-pill`), luminancia y peso tipográfico (font-weight: 700), sin desplazamientos físicos (`translateY`) que alteren la alineación.
* **FOCUS:**
  * Foco accesible por teclado: `outline: 2px solid var(--primary); outline-offset: 2px; box-shadow: var(--elevation-none);`.
  * Prohibido simular focus con spreads multicolores de `box-shadow`.
* **DISABLED:**
  * Plano y apagado: `transform: none; box-shadow: var(--elevation-none); opacity: 0.5; pointer-events: none;`.

---

## 6. INPUTS Y FORMULARIOS

### Regla para Campos de Entrada:
* Los campos de texto, números y áreas de texto se apoyan directamente en el canvas o en el modal.
* **DEFAULT:** `border: 1px solid var(--border); box-shadow: var(--elevation-none);`
* **FOCUS:** `border-color: var(--primary); outline: 2px solid var(--primary); outline-offset: -1px; box-shadow: var(--elevation-none);`
* **ERROR:** `border-color: var(--error); outline: 2px solid var(--error); outline-offset: -1px; box-shadow: var(--elevation-none);`
* **Por qué no usar box-shadow de 4 colores en focus:** Las sombras de foco extendidas (`0 0 0 4px rgba(...)`) generan ruido visual, compiten con el contenido de las tarjetas adyacentes y se cortan cuando el contenedor tiene `overflow: hidden`.

---

## 7. SELECCIÓN DE TARJETAS Y WALLETS: ELEVACIÓN COMO PROTAGONISTA

La selección se basa en la metáfora:
> **"Esta tarjeta está ligeramente por encima de las demás"**  
> y NO: **"Esta tarjeta tiene un borde grueso o un halo luminoso"**.

### Reglas de Diseño de Selección:
1. **Micro-elevación física (`translateY`):**
   El elemento seleccionado se aproxima físicamente al usuario (`translateY(-2px)` en desktop, `-1px` en mobile).
2. **Sombra contextual:**
   `--elevation-selection` en página, `--elevation-selection-modal` dentro de diálogos.
3. **Opacidad constante al 100%:**
   Las tarjetas no seleccionadas conservan `opacity: 1`. Jamás apagar (`opacity: 0.7`) ni desaturar tarjetas hermanas.
4. **Sin distorsión de escala:**
   `scale: 1`. Modificar `scale(1.03)` desenfoca fuentes en pantallas estándar y altera el grid layout.
5. **Checkmark opcional:**
   Cualquier indicador de verificación (icono check) es opcional y secundario; la elevación debe bastar.

### Primitiva Arquitectónica: `SelectableSurface`
Ubicación: `@/components/ui/SelectableSurface`

```tsx
import { SelectableSurface } from '@/components/ui'

// En una página estándar:
<SelectableSurface selected={isSelected} onClick={onToggle}>
  <TarjetaContenido />
</SelectableSurface>

// Dentro de un modal:
<SelectableSurface selected={billeteraId === b.id} context="modal" onClick={() => setBilleteraId(b.id)}>
  <BilleteraCard billetera={b} />
</SelectableSurface>
```

---

## 8. ADAPTACIÓN RESPONSIVE

El sistema está validado en los 5 breakpoints canónicos:
* **320px** (Mobile compacto)
* **375px** (Mobile estándar)
* **768px** (Tablet)
* **1024px** (Desktop laptop)
* **1440px** (Desktop amplio)

### Reglas Responsive:
1. **No inventar sombras arbitrarias por media query:** Los tokens se mantienen coherentes en todos los tamaños.
2. **Prevención de Clipping:** En contenedores con scroll horizontal o vertical (`overflow: auto`), garantizar al menos `padding: 4px` para que el blur de la elevación no se recorte en los extremos del contenedor.
3. **Touch vs Hover:** En pantallas táctiles (`@media (hover: none)`), no depender de estados `:hover` para comunicar interactividad; utilizar `:active` con transiciones cortas (80ms a 120ms).
4. **Modales a BottomSheets:** En mobile (<768px), los modales se presentan como láminas inferiores ancladas al fondo de la pantalla con `--elevation-lg`, proyectando sombra exclusivamente hacia arriba.

---

## 9. LIGHT MODE VS DARK MODE (*Tinta Nocturna y Plata*)

| Característica | Light Mode | Dark Mode (*Tinta Nocturna y Plata*) |
| :--- | :--- | :--- |
| **Color Base de Sombra (`--shadow-color-rgb`)** | `13, 25, 45` (`rgba(13, 25, 45, ...)`, azul noche profundo) | `2, 4, 10` (`rgba(2, 4, 10, ...)`, tinta nocturna difuminada) |
| **Opacidad Key Shadow** | Progresiva y discreta (`0.04` a `0.15`) | Progresiva, amplia y suave (`0.16` a `0.40`, sin manchas densas `>= 0.70`) |
| **Luz Ambiental** | Amplia dispersión para separar del fondo marfil | Sombras amplias y difuminadas con radio generoso, sin biseles blancos |
| **Filtros `drop-shadow`** | Monotónicos `0.07 -> 0.10 -> 0.14` + `--drop-shadow-contrast` (`0.45`) | Monotónicos `0.16 -> 0.22 -> 0.28` + `--drop-shadow-contrast` (`0.56`) |

---

## 10. CUÁNDO NO USAR SOMBRA (`--elevation-none`)

1. **Elementos dentro de contenedores que ya tienen sombra:** Botones secundarios, badges, inputs y elementos decorativos dentro de una card o modal deben usar `box-shadow: var(--elevation-none)`.
2. **Celdas y filas de tabla:** Para separar filas, utilizar `border-bottom: 1px solid var(--border)` o alternancia de fondo (`var(--surface-alt)`), nunca sombras individuales por fila.
3. **Indicadores de estado o Badges:** Para badges de estado ("Pagado", "Pendiente"), usar fondo suave y color tipográfico, jamás `box-shadow: 0 0 8px #10b981`.
4. **Barras de progreso y medidores:** No aplicar sombras internas (`box-shadow: inset ...`) para simular volumen o relieve.
5. **Divisores y separadores:** Usar bordes semánticos de 1px.
6. **Prohibición de `text-shadow` y `drop-shadow(...)` literales:** Queda prohibido declarar `text-shadow` distinto de `none` o `filter: drop-shadow(...)` con valores literales (usar únicamente `var(--drop-shadow-xs|sm|md|contrast)` cuando se requiera contraste de íconos/logos sobre color). Tampoco se permiten clases Tailwind de sombra no tokenizadas (`shadow`, `shadow-inner`, `shadow-2xl`, `shadow-[...]`, `drop-shadow-*`, `shadow-primary/*`).

---

## 11. EJEMPLOS DE CÓDIGO: CORRECTO VS INCORRECTO

### Caso 1: Selector de Tipo de Operación (Egreso / Ingreso)

```css
/* ❌ INCORRECTO: Glow verde/rojo y sombra dispersa */
.typeButtonActive {
  background: #10b981;
  box-shadow: 0 4px 15px rgba(16, 185, 129, 0.4); /* Glow artificial */
  transform: scale(1.05); /* Descuadra layout */
}

/* ✅ CORRECTO: Selector cápsula oficial con elevación pill sin transform */
.typeButtonActive {
  background: var(--selector-pill-bg-active);
  box-shadow: var(--elevation-pill);
  transform: none;
  color: var(--text);
  font-weight: 700;
}
```

### Caso 2: Menú Desplegable / Dropdown

```css
/* ❌ INCORRECTO: Sombra dura hardcodeada y sin token */
.dropdownMenu {
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
  border: none;
}

/* ✅ CORRECTO: Nivel MD con borde semántico */
.dropdownMenu {
  box-shadow: var(--elevation-md);
  border: 1px solid var(--border);
  background: var(--surface);
}
```

### Caso 3: Input de Formulario

```css
/* ❌ INCORRECTO: Sombras de halo multicolor simulando foco */
.input:focus {
  box-shadow: 0 0 0 3px rgba(13, 32, 69, 0.08), 0 1px 2px rgba(0,0,0,0.05);
}

/* ✅ CORRECTO: Outline estándar accesible y elevación plana */
.input:focus {
  outline: 2px solid var(--primary);
  outline-offset: -1px;
  box-shadow: var(--elevation-none);
}
```

### Caso 4: Tarjeta de Billetera Seleccionada dentro de TransaccionModal

```css
/* ❌ INCORRECTO: Apagar a las otras tarjetas y mancha negra en dark */
.walletUnselected {
  opacity: 0.75;
}
.walletSelected {
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.6);
  border: 2px solid var(--primary);
}

/* ✅ CORRECTO: Ambas conservan 100% de opacidad, elevación modal contextual */
.wallet {
  opacity: 1;
  box-shadow: var(--elevation-none);
  transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}
.wallet[data-selected="true"] {
  opacity: 1;
  transform: translateY(-2px);
  box-shadow: var(--elevation-selection-modal);
}
```

---

## 12. GUARDRAIL DE CÓDIGO (AUDITORÍA AUTOMÁTICA)

Para garantizar que ninguna nueva contribución agregue sombras literales, `text-shadow`, `filter: drop-shadow(...)` sin token, clases Tailwind de sombra fuera de escala o recortes de contención:

```bash
# Auditoría estricta de elevación (falla automáticamente con exit code 1 ante > 0 hallazgos)
npm run audit:elevation

# Auditoría integral de reglas de diseño unificado contra la línea base (incluye R04, R05, R21 y R41)
npm run audit:rules

# Flujo completo de lint (ejecuta eslint + audit:rules + audit:elevation)
npm run lint
```

El candado `npm run audit:elevation` corre de manera obligatoria dentro de `npm run lint` y en el hook `pre-push` (`scripts/install-hooks.mjs`), validando en todos los archivos `.css`, `.scss`, `.tsx`, `.ts`, `.jsx` y `.js` de `src/` que toda declaración utilice exclusivamente `var(--elevation-*)`, `var(--focus-ring)` o `var(--drop-shadow-*)`. La contención anti-recortes se verifica además con `R21 = 0`, `R41 = 0` y la suite unitaria `src/styles/contencionRecortes.test.ts`.
