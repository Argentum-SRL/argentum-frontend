# Reglas del frontend: general (detalle)

Copia textual de lo que decía CLAUDE.md hasta el 15/12/2026, ordenada por tema (paso fase_ahorro_c_front). Se lee solo cuando el paso toca este tema. Si algo de acá choca con CLAUDE.md, manda CLAUDE.md. Los números de espaciado, colores, radios y sombras salen de src/styles/tokens.css y elevation.css. Un plan con fecha nombrado acá es viejo: el plan vigente es claude/PLAN_VIGENTE.md del Project.

# REGLAS OBLIGATORIAS DE FRONTEND — ARGENTUM

## Cómo responderle a Sebastián (regla n.º 1, 26/10/2026)
Sin explicaciones y sin vueltas. Solo: indicaciones, prompts, pushear o no, comandos completos y decisiones de negocio, siempre en pasos simples. Nada de causas técnicas, diagnósticos ni hallazgos.

Nota: `.agents/`, `.claude/` y `.codex/` no se versionan en Git. Este archivo es la fuente canónica.

10. **Verificación Previa y Candado:**
   - Correr `npm run lint` (que ejecuta `eslint`, `audit:rules` y `audit:elevation`), `node scripts/audit-design-rules.mjs` y `npm run audit:elevation` antes de cualquier commit/push.
   - La línea base solo se actualiza con `node scripts/audit-design-rules.mjs --update-baseline` y nunca debe sufrir aumentos.
   - En cada push corre el candado automático de 4 controles (`audit:rules` + `audit:elevation` + `audit:modales` + `audit:avisos`, instalado por `scripts/install-hooks.mjs`); está prohibido usar `--no-verify`.

11. **Plan vigente (13/11/2026):** Plan único en el Project de Claude.ai: `claude/PLAN_VIGENTE_12-11.md` (versión 4). El front no hace cuentas de plata: las pide al backend con useSimulacionBackend. Lo que queda son ayudas de escritura (src/utils/ayudasEscritura.ts) y dibujo, registradas en scripts/formulas-plata-base.json; npm run audit:plata falla si aparece una cuenta nueva. Pruebas de front con Vitest (npm test). La cuota, el total financiado y el recargo de una compra en cuotas los calcula el backend (GET /grupos-cuotas/simular con useSimularCuotas); el front no los calcula. Textos sin tecnicismos: nada de jerga técnica ni financiera en lo que ve el usuario; en Análisis lo controla src/pages/app/analisis/sinTecnicismos.test.ts. La carpeta de auditorías es `D:\Argentum\auditorias` (variable `ARGENTUM_AUDITORIAS_DIR`); nunca `..\auditorias`.
