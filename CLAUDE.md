# Argentum frontend: núcleo (se lee siempre)

## Cómo responderle a Sebastián (regla n.º 1, 26/10/2026)
Sin explicaciones y sin vueltas. Solo: indicaciones, prompts, pushear o no, comandos completos y decisiones de negocio, siempre en pasos simples. Nada de causas técnicas, diagnósticos ni hallazgos.

## Cómo se usa este archivo (desde el 15/12/2026, fase_ahorro_c)
- Este archivo es lo único que se lee siempre. El detalle de cada tema está en docs/reglas/: se lee solo el archivo del tema que toca el paso.
- DISENO_UNIFICADO.md es la constitución visual, pero no se lee entero: se lee solo la sección (§) del tema que se toca (lista abajo).
- RESPONSIVE.md se lee completo antes de cualquier cambio que dependa del ancho de pantalla (pedidos "para mobile", "para tablet", "para escritorio" o que nombren un dispositivo). Manda sobre cualquier otro documento.
- Si algo de docs/reglas/ choca con este archivo, manda este archivo. Los números de espaciado, colores, radios y sombras salen de src/styles/tokens.css y src/styles/elevation.css, nunca de un documento.
- El plan vigente es claude/PLAN_VIGENTE.md del Project de Claude.ai. Reglas fijas de cada paso de Antigravity: D:\Argentum\auditorias\REGLAS_ANTIGRAVITY.md.
- .agents/, .claude/ y .codex/ no se versionan en Git: este archivo y docs/reglas/ son la fuente.
- Las reglas numeradas de antes (0 a 32) conservan su número dentro de docs/reglas/: general.md (10 y 11), estilos.md (1, 2, 6, 7, 12, 16, 19, 20, 29, 30 y 31), modales_controles.md (3, 4, 5, 8, 9, 26, 28 y 32) y pantallas.md (0, 13, 14, 15, 17, 18, 21, 22, 23, 24, 25 y 27).

## Detalle por tema (docs/reglas/)
- general.md: verificación y candado, el front no hace cuentas de plata, texto anterior del encabezado.
- estilos.md: tokens, sombras y contención, z-index, prohibiciones absolutas, skeletons, barras del sistema y PWA, márgenes de módulos, recortes y popovers, tema claro y oscuro, espaciado Gestalt.
- modales_controles.md: selectores (SegmentedControl), anatomía y espaciado de modales, altura de modales, componentes de dominio, controles base, foco y movimiento, botones, formularios e inputs.
- pantallas.md: celular, tablet y escritorio, pantallas de referencia, perfil, seguridad, notificaciones, banners, dropdowns, monedas, botones de cierre y colapso, Análisis, admin, avisos, Deudas (7.1).
- cuentas.md: decisiones permanentes de UI y Dashboard y todo varias cuentas (fecha de saldo, apartado, tasas, rendimientos, cuotas sin tarjeta, validaciones, plazo fijo vencido y avisos de cuentas).
- agents_viejo.md: lo que solo decía AGENTS.md hasta el 15/12/2026 (puede tener números viejos; mandan tokens.css y este archivo).

## DISENO_UNIFICADO.md por tema (leé solo esa sección)
§2 espaciado · §3 sombras · §4 z-index · §5 SegmentedControl · §6 botones · §7 modales · §8 contención · §9 animaciones · §10 lo prohibido · §12 responsive · §15 controles base y foco · §16 barras del sistema y PWA · §17 márgenes de módulos · §18 dropdowns · §19 monedas · §20 botones de cierre · §21 CollapseToggle · §22 admin · §23 pantallas de referencia · §24 sin conexión · §25 foco en inputs dentro de cards · §26 color y tema · §27 Gestalt y R43 · §28 formularios y R44 · §29 carga, vacíos, errores y feedback async · §30 motion y R45–R47.

## Reglas que valen siempre
- Solo tokens de tokens.css y elevation.css para sombras, z-index, radios y espaciados; nada de literales sueltos.
- Componentes canónicos: ui/SegmentedControl para todo selector de elección; ui/WheelPicker (con src/utils/haptics.ts para respuesta háptica) como única primitiva obligatoria de rueda; Modal base con ModalFooter y stepDots para todo modal u hoja; ui/MontoInput para todo monto; Button, IconButton, Field, Input y SelectInput (nunca un select nativo en páginas); MovimientoAvatar para filas de movimientos; BilleteraCard; CollapseToggle; MontoFit para montos que no entran; ui/EmptyState (con shape="pill" en CTAs y acción de limpiar en vacíos de búsqueda/filtro); ui/ErrorState (con "Reintentar" ante fallos sin datos, nunca falso estado vacío); ui/Skeleton (geometría sin CLS y SummaryBarSkeleton).
- Feedback asíncrono y modales (Prioridad 2, §29): toda mutación/descarga lleva estado de carga y guarda temprana anti doble envío; todo Modal durante una mutación bloquea el cierre con closeOnOverlayClick={!loading} y closeOnEscape={!loading}.
- Motion y micro-interacciones (Prioridad 3, §30): solo tokens `--motion-*` y `--ease-*` (cero duraciones/curvas literales, cero animaciones de layout o `font-weight`, cero rebote); cero cierres en seco en modales/popovers (`useAnimatedPresence` + `motionTimings.ts`); usar `<Collapsible>` para desplegables, `<StepTransition>` para pasos/wizards, `src/utils/haptics.ts` para háptica y `src/utils/chartMotion.ts` (`isAnimationActive={!prefersReducedMotion}`) en gráficos Recharts; `@media (prefers-reduced-motion: reduce)` obligatorio en todo `.css` con motion.
- Excepciones permanentes que no se tocan: BalanceCard.tsx, BalanceCard.module.css y ui/SegmentedControl.*.
- Altura de modales: todo modal u hoja mide lo que mide su contenido con tope var(--modal-max-h). Lo controla npm run audit:modales (antes de cada push, en la CI y en el build de Cloudflare). Nunca se saltea: prohibido git push --no-verify.
- Puntos de corte únicos: celular (max-width: 767.98px), tablet (min-width: 768px) and (max-width: 1023.98px), escritorio (min-width: 1024px). En JS el ancho se lee solo con useViewport.
- autoFocus solo con esPunteroFino() (src/utils/foco.ts): en el celular el teclado nunca se abre solo.
- El front no hace cuentas de plata: las pide al backend (lo controla npm run audit:plata).
- En la interfaz nunca "ARS" ni "USD": "Pesos" y "Dólares".
- Cartelitos y campanita siguen REGLAS_TEXTOS_WEB.md (copia idéntica a la del backend; se cambia primero allá). Ningún texto que ve el usuario usa jerga técnica ni financiera.
- Accesibilidad: contraste WCAG 2.2 AA, foco visible, zona táctil de 44px, letra mínima de 11px e inputs de 16px o más en celular.
- Las reglas R01 a R47 de scripts/audit-design-rules.mjs tienen línea base que solo baja (node scripts/audit-design-rules.mjs --update-baseline, nunca a mano).
- Prohibido borrar archivos salvo autorización explícita de Sebastián en el prompt del paso. Ningún archivo de más de 1.300 líneas.

## Controles (una sola vez por paso)
- Al terminar un paso: npm run verificar (eslint, audit:rules, audit:elevation, audit:plata, audit:autofocus y todos los tests de Vitest, que ya incluyen alturaModales y los cartelitos). El build (audit:modales, tsc -b y vite build) lo corre paso.py cierre. No se corren aparte.
- Antes de cada push corre el candado de scripts/install-hooks.mjs (audit:rules, audit:elevation, audit:modales y audit:avisos).

## Si trabajás directo en main (colaborador, desde el 16/12/2026)
Vale para Manuel y para cualquier herramienta de IA que use.
- Después de cada git pull: npm install. Deja activo el candado antes de cada push (scripts/install-hooks.mjs). Prohibidos git push --no-verify y git push --force.
- Antes de pushear: npm run verificar. La CI corre todo en cada push a main; si queda en rojo, se arregla antes de seguir con otra cosa.
- Todo cambio de comportamiento lleva su test (Vitest, solo funciones puras). Si la lógica está dentro de un componente, se pasa a un archivo .ts al lado (ej.: compraAnterior.ts de CalculoCuotasResumen, confirmacionIdentidad.ts de IdentidadModal) y se prueba ahí.
- Ramas: solo main. varias-cuentas se cerró y se borró el 16/12/2026; las ramas viejas quedan como tags archivo/*. No crear ramas sin pedido de Sebastián.
- No tocar el .env.
- Antes de cambiar algo, leé el archivo de docs/reglas/ del tema y la sección de DISENO_UNIFICADO.md que corresponda.
