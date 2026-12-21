#!/usr/bin/env node
/**
 * scripts/audit-design-rules.mjs
 * Auditoría automática de reglas de diseño unificado en Argentum.
 * Reglas de R01 a R14. Línea base estricta que solo puede bajar.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

// Escala permitida para R08 (gap en px)
const GAPS_PERMITIDOS = new Set([0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48]);

// Escala permitida para R15 (@media min/max-width/height en px) — sincronizada con puntosDeCorte.test.ts
const BREAKPOINTS_PERMITIDOS = new Set([
  767.98, 768, 1023.98, 1024, 1440, 1920, 2560,
]);

// Excepción única del corte 1199.98 / 1200 solo en el header de computadora
const ARCHIVO_CORTE_HEADER = 'components/layout/AppLayout/AppLayout.module.css';
const BREAKPOINTS_HEADER_EXTRA = new Set([1199.98, 1200]);

// Lista cerrada de archivos autorizados para conservar !important inevitables (R10 = 24)
export const R10_ARCHIVOS_PERMITIDOS = new Set([
  'styles/sileo.css',
  'index.css',
  'components/ui/GoogleLoginButton/GoogleLoginButton.module.css',
  'pages/admin/AnimacionPreviewPage.module.css',
]);

// Nombres y descripciones de reglas fijas
export const RULE_DEFS = {
  R01: 'z-index con literal >= 100 fuera de var(--z-*) o negativo (< 0) en CSS o TSX (0-99 permitido para orden local)',
  R02: 'border-radius con 24px en cualquier forma',
  R03: 'Margen negativo sin comentario r03-ok válido (solapamiento, sangrado, alineación óptica)',
  R04: 'box-shadow con alguna capa fuera de var(--elevation-*), var(--focus-ring), none, inherit o unset (evaluado capa por capa) o filter: drop-shadow(...) literal fuera de var(--drop-shadow-*)',
  R05: 'box-shadow, -webkit-box-shadow (fuera de autofill en src/index.css) o filter con --drop-shadow- usando !important',
  R06: 'cubic-bezier con rebote (y1 o y2 mayor a 1)',
  R07: 'border-top distinto de none/0 dentro de selector footer',
  R08: 'gap, row-gap o column-gap en px fuera de la escala {0,2,4,6,8,12,16,20,24,32,40,48}',
  R09: 'overflow-x: hidden !important',
  R10: 'Prohibido agregar !important fuera de casos indispensables de navegador/accesibilidad (anti-zoom iOS 16px, reduced-motion, overrides de terceros)',
  R11: 'Componente modal/dialog/drawer/sheet TSX que no usa ni importa ui/Modal',
  R12: 'Definiciones de selectores heredados (.segmented*, .methodGrid, etc.) fuera de SegmentedControl',
  R13: 'Definición de .stepDots en CSS (meta de unificación: 1)',
  R14: 'Infracciones en SegmentedControl.module.css (transform, !important, margen negativo, z-index, etc.)',
  R15: '@media con (min|max)-(width|height) en px fuera de la escala permitida',
  R16: 'text-overflow: ellipsis o overflow: hidden en .label, .description o .pill de SegmentedControl',
  R17: 'width o max-width >= 300px con !important en CSS',
  R18: 'height o min-height en px >= 120 dentro de selectores con Step, slide, slidesContainer, modalRoot o formBody',
  R19: 'unidad vh (no dvh) en height, min-height o max-height en CSS',
  R20: 'en CSS de modales/hojas, clases de formulario/campo/grupo/sección/bloque/fila/body/contenido con margin-top, margin-bottom, gap o row-gap en px distinto de 8, 16 o 24 (o sin var(--modal-*))',
  R21: 'contenedor con overflow que recorta cuyo padding es menor que el alcance de la sombra o levantamiento de lo que contiene (análisis estático best effort)',
  R22: 'TSX que usa el Modal base y contiene elementos de formulario sin ningún data-modal-block',
  R23: 'Selectores de carrusel/card de billetera (.billeterasCarousel*, .billeteraSelectWrap, .tarjetaSelectWrap, :global(.wc, :global(.chip) fuera de Modal base y BilleteraCard/RealCardPreview',
  R24: 'Renderers de movimientos que dibujan SubcategoriaIcon/CategoriaIcon directamente dentro de un .map de transacciones/movimientos/cuotas fuera de MovimientoAvatar',
  R25: 'Renderers de movimientos que dibujan íconos específicos (ArrowDownLeft, etc.) directamente dentro de un .map de transacciones/movimientos/cuotas fuera de MovimientoAvatar',
  R26: 'data-modal-stack en un contenedor que tenga como hijo un header o footer del modal',
  R27: 'estilo inline con margin/padding vertical dentro de un modal',
  R28: 'outline: none o outline: 0 sin :focus, :focus-visible o :focus-within con indicador visible en el mismo selector base (alcance decisión 3)',
  R29: 'transition: all o transition-property: all en componentes o páginas del alcance decisión 3',
  R30: 'animation o transition sin cobertura por @media (prefers-reduced-motion: reduce) en el mismo selector base (alcance decisión 3)',
  R31: 'regla :hover con transform/scale/translate fuera de @media (hover: hover) en el alcance decisión 3',
  R32: 'input, textarea o select real con tamaño de fuente resuelto < 16px en pantallas móviles (<= 768px)',
  R33: 'fila de botones del footer de modal con separación (gap) distinta de var(--modal-footer-btn-gap)',
  R34: 'Elemento <select> nativo en TSX de producción fuera de pages/admin/diseno/** (requiere SelectInput o componente unificado de dropdown)',
  R35: 'Margen o padding perimetral redundante en raíces de módulos de páginas (pages/app/**) que duplique el shell AppLayout',
  R36: 'Texto visible al usuario con códigos de moneda "ARS" o "USD" en lugar de "Pesos" o "Dólares" en la UI de la app (pages/app/** y components/**)',
  R37: 'Botón de cerrar o descartar con forma no circular (debe tener border-radius: 50% o 9999px)',
  R38: 'Botón o disparador de colapso ad-hoc (requiere componente unificado CollapseToggle)',
  R39: 'Botón icon-only con border-radius distinto de 50% o botón estándar con borde (border != none/0) fuera de Button.module.css (.outline), SegmentedControl, SelectInput y controles especializados',
  R40: 'Elemento <button> nativo sin atributo type explícito ("button", "submit" o "reset") en TSX',
  R41: 'Reglas anti-recorte y contención (R41.1 flex+ellipsis, R41.2 overflow-y:visible y padding/scroll-padding en scrollers horizontales, R41.3 popovers absolutos en overflow y portales UI con --z-popover-top, R41.4 íconos SVG animados y avatares canónicos con overflow visible y flex-shrink: 0)',
  R42: 'Sincronización de selectores dark (R42.1: .dark + [data-theme="dark"]), prohibición de colores literales CSS (R42.2, R42.2b funciones oklch/oklab/lch/lab/hwb y color-mix literal, R42.2c palabras clave de color) y colores literales/Tailwind en TSX (R42.3)',
  R43: 'Escala rítmica estricta en padding/margin (R43.1), interlineado jerárquico sin px fijos (R43.2), proximidad Gestalt en modales (R43.3) y aire táctil Thumb Room >= 8px en controles (R43.4)',
  R44: 'Integridad de formularios e inputs (R44.1 labels y controles accesibles, R44.2 ARIA de error y auth, R44.3 teclados móviles y noValidate, R44.4 bordes WCAG --border-control, variables fantasma y doble submit)',
  R45: 'Tokens obligatorios de duración (--motion-*) y curva (--ease-*) en transition* y animation* (cero literales ms/s, ease* o cubic-bezier fuera de tokens.css)',
  R46: 'Prohibido animar propiedades de layout (width, height, margin, padding, top/left/right/bottom, background-position) y propiedades discretas (font-weight) en transition o @keyframes',
  R47: 'Cero @keyframes duplicados entre archivos, cero @keyframes muertos/huérfanos y cobertura completa de @media (prefers-reduced-motion: reduce) para transition y animation',
  R48: 'Elemento <div/span/li onClick> interactivo sin role válido, tabIndex y onKeyDown (accesibilidad de teclado)',
  R49: 'Pie de modal F1: máximo 2 botones y prohibido renderizar un tercer <Button>/<button> hermano de <ModalFooter> en wrappers .formFooter, modalStyles.footer o prop footer={} de <Modal> (salvo DateInput.tsx y TimeInput.tsx)',
  R50: 'Cero bordes visibles (border != none/0 o border-color != transparent) en botones, chips y tarjetas de categorías/subcategorías',
  R51: 'Unificación Global de Botones: 0 usos de shape="rounded" en TSX de producción, prohibido border-radius: var(--control-radius) en .footer de Modal.module.css y prohibido .hasLeftIcon/.hasRightIcon en Button.module.css',
  R52: 'Prohibición total de imports o referencias a lucide-react en src/**/*.ts y src/**/*.tsx',
  R53: 'Prohibición de manipular document.body.style.overflow fuera de src/utils/bodyScrollLock.ts (y tests)',
  R54: 'Prohibición de z-index numérico literal en position: fixed (CSS, exige var(--z-*)) y de zIndex numérico literal >= 10 en estilos inline de TSX',
  R55: 'Prohibición de justify-content: center sin safe dentro de bloques CSS con scroll (overflow-y: auto|scroll u overflow: auto|scroll)',
  R56: 'Prohibición de overflow, overflowX u overflowY inline en style={{ ... }} de TSX que pisen la contención CSS',
  R57: 'Exigencia de overflow="visible" en todo <svg> inline de componentes TSX (excluyendo BalanceCard, SegmentedControl y tests)',
};

// Eliminar comentarios de CSS para análisis limpio
function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

// Parser de bloques CSS con contador de llaves (sin retroceso de regex)
function parseCssBlocks(css) {
  const blocks = [];
  let i = 0;
  const n = css.length;
  while (i < n) {
    const braceOpen = css.indexOf('{', i);
    if (braceOpen === -1) break;
    const selector = css.substring(i, braceOpen).trim();
    let depth = 1;
    let j = braceOpen + 1;
    while (j < n && depth > 0) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}') depth--;
      j++;
    }
    const body = css.substring(braceOpen + 1, j - 1);
    blocks.push({ selector, body });
    if (body.includes('{')) {
      blocks.push(...parseCssBlocks(body));
    }
    i = j;
  }
  return blocks;
}

// Divide una lista CSS por comas de nivel superior respetando paréntesis anidados (B-06)
function splitTopLevelCommasCss(value) {
  const parts = [];
  let current = '';
  let depth = 0;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;
    if (ch === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

// Valida que una capa individual de box-shadow sea token canónico o alias local con respaldo canónico (B-06)
function isValidR04BoxShadowLayer(layer) {
  if (/^var\(\s*(?:--elevation-[a-zA-Z0-9_-]+|--focus-ring)\s*\)$/.test(layer)) {
    return true;
  }
  if (/^var\(\s*--[a-zA-Z0-9_-]+\s*,\s*var\(\s*(?:--elevation-[a-zA-Z0-9_-]+|--focus-ring)\s*\)\s*\)$/.test(layer)) {
    return true;
  }
  return false;
}

// Analizar archivo CSS
export function auditCssFile(filePath, relPath, content) {
  const violations = {
    R01: 0, R02: 0, R03: 0, R04: 0, R05: 0,
    R06: 0, R07: 0, R08: 0, R09: 0, R10: 0,
    R11: 0, R12: 0, R13: 0, R14: 0,
    R15: 0, R16: 0, R17: 0, R18: 0, R19: 0,
    R20: 0, R21: 0, R22: 0, R23: 0, R24: 0, R25: 0,
    R26: 0, R27: 0, R28: 0, R29: 0, R30: 0, R31: 0,
    R32: 0, R33: 0, R34: 0, R35: 0, R36: 0, R37: 0, R38: 0, R39: 0, R40: 0, R41: 0, R42: 0, R43: 0, R44: 0, R45: 0, R46: 0, R47: 0,
    R48: 0, R49: 0, R50: 0, R51: 0,
    R52: 0, R53: 0, R54: 0, R55: 0, R56: 0, R57: 0,
  };

  const isSegmentedControl = relPath.endsWith('SegmentedControl.module.css');
  const isBalanceCard = relPath.endsWith('BalanceCard.module.css');
  const cleanContent = stripCssComments(content);

  // R10: Total de !important
  const importantMatches = cleanContent.match(/!important/g);
  if (importantMatches) {
    violations.R10 = importantMatches.length;
  }

  // R09: overflow-x: hidden !important
  const r09Matches = cleanContent.match(/overflow-x\s*:\s*hidden\s*!important/gi);
  if (r09Matches) {
    violations.R09 = r09Matches.length;
  }

  // R06: cubic-bezier con y1 o y2 > 1
  const bezierRegex = /cubic-bezier\s*\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/g;
  let bMatch;
  while ((bMatch = bezierRegex.exec(cleanContent)) !== null) {
    const y1 = parseFloat(bMatch[2]);
    const y2 = parseFloat(bMatch[4]);
    if (y1 > 1 || y2 > 1) {
      violations.R06++;
    }
  }

  // R13: define .stepDots (excluye la definición canónica de src/components/ui/Modal/Modal.module.css)
  const isModalCanonical = relPath.endsWith('components/ui/Modal/Modal.module.css') || relPath.endsWith('Modal/Modal.module.css');
  if (!isModalCanonical && /\.stepDots\b/.test(cleanContent)) {
    violations.R13 = 1;
  }

  // R12: clases heredadas de selector fuera de SegmentedControl.module.css (y .currencyToggle/.currencyBtn fuera de SegmentedControl y BalanceCard)
  if (!isSegmentedControl) {
    const r12Regex = isBalanceCard
      ? /\.(segmented[a-zA-Z0-9_-]*|methodGrid|timingGrid|planGrid|networkGrid|catGrid|tabsContainer|tabBtn)\b/g
      : /\.(segmented[a-zA-Z0-9_-]*|methodGrid|timingGrid|planGrid|networkGrid|catGrid|tabsContainer|tabBtn|currencyToggle|currencyBtn)\b/g;
    const r12Matches = cleanContent.match(r12Regex);
    if (r12Matches) {
      violations.R12 = r12Matches.length;
    }
  }

  // R03: margen negativo sin comentario r03-ok válido (Decisión 7)
  const lines = content.split('\n');
  let inMultiComment = false;
  for (let idx = 0; idx < lines.length; idx++) {
    const rawLine = lines[idx];
    const stripped = rawLine.trim();
    if (stripped.includes('/*') && !stripped.includes('*/')) {
      inMultiComment = true;
      continue;
    }
    if (inMultiComment) {
      if (stripped.includes('*/')) inMultiComment = false;
      continue;
    }
    const lineNoComment = rawLine.replace(/\/\*(?!.*r03-ok)[\s\S]*?\*\//g, '');
    const m = /(?:^|[;\s])(margin(?:-[a-z]+)?)\s*:\s*([^;!}]+)/i.exec(lineNoComment);
    if (m) {
      const prop = m[1].toLowerCase();
      const val = m[2].trim();
      if (!prop.includes('collapse')) {
        const isNeg = /-\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|dvh|cqi)?\b/.test(val) ||
                      val.includes('calc(-1') ||
                      (val.includes('clamp(') && val.includes('-'));
        if (isNeg) {
          let hasValidComment = false;
          const mCurr = /\/\*\s*r03-ok:\s*([^*/]+?)\s*\*\//.exec(rawLine);
          if (mCurr && mCurr[1].trim().length >= 15) {
            hasValidComment = true;
          } else {
            let lookBack = idx - 1;
            while (lookBack >= 0 && !lines[lookBack].trim()) lookBack--;
            if (lookBack >= 0) {
              const mPrev = /\/\*\s*r03-ok:\s*([^*/]+?)\s*\*\//.exec(lines[lookBack]);
              if (mPrev && mPrev[1].trim().length >= 15) {
                hasValidComment = true;
              }
            }
          }
          if (!hasValidComment) {
            violations.R03++;
          }
        }
      }
    }
  }

  // Analizar bloques y reglas CSS
  // Separamos bloques selector { cuerpo }
  const ruleBlockRegex = /([^{}]+)\{([^{}]+)\}/g;
  let blockMatch;
  while ((blockMatch = ruleBlockRegex.exec(cleanContent)) !== null) {
    const selector = blockMatch[1].trim();
    const body = blockMatch[2];

    // R07: border-top distinto de none/0 en selector con 'footer'
    if (/footer/i.test(selector)) {
      const borderTopMatch = body.match(/(?:^|[;\s])border-top\s*:\s*([^;!}]+)/i);
      if (borderTopMatch) {
        const val = borderTopMatch[1].trim().toLowerCase();
        if (val !== 'none' && val !== '0' && val !== '0px') {
          violations.R07++;
        }
      }
    }

    // Declaraciones dentro del cuerpo del bloque
    const declarations = body.split(';');
    for (const rawDecl of declarations) {
      const decl = rawDecl.trim();
      if (!decl) continue;

      const colonIdx = decl.indexOf(':');
      if (colonIdx === -1) continue;

      const prop = decl.substring(0, colonIdx).trim().toLowerCase();
      const val = decl.substring(colonIdx + 1).trim();

      // R01 (B-07): z-index estricto (solo enteros 0..99 locales; < 0 o >= 100 requiere var(--z-*))
      if (prop === 'z-index') {
        const cleanVal = val.replace(/!important/g, '').trim();
        const isVarZ = /^var\(--z-[a-z0-9-]+\)$/i.test(cleanVal);
        const standardKeywords = new Set(['auto', 'inherit', 'initial', 'unset']);
        if (!isVarZ && !standardKeywords.has(cleanVal)) {
          const num = Number(cleanVal);
          if (Number.isInteger(num) && num >= 0 && num <= 99) {
            // Válido: entero 0 a 99 para orden local
          } else {
            violations.R01++;
          }
        }
      }

      // R02: border-radius con 24px
      if (prop.startsWith('border-') && prop.includes('radius')) {
        if (/\b24px\b/i.test(val)) {
          violations.R02++;
        }
      }

      // R04 (B-06 capa por capa) & R05 (B-09 ampliado a -webkit-box-shadow y filter con --drop-shadow-)
      if (prop === 'box-shadow') {
        // R05: con !important
        if (/!important/i.test(decl)) {
          violations.R05++;
        }
        // R04: validar 100% de las capas separadas por coma de nivel superior
        const cleanVal = val.replace(/!important/gi, '').replace(/\s+/g, ' ').trim();
        const isKeyword = ['none', 'inherit', 'initial', 'unset'].includes(cleanVal);
        if (!isKeyword) {
          const layers = splitTopLevelCommasCss(cleanVal);
          const allValidLayers = layers.length > 0 && layers.every(isValidR04BoxShadowLayer);
          if (!allValidLayers) {
            violations.R04++;
          }
        }
      }

      if (prop === '-webkit-box-shadow') {
        const isIndexAutofill =
          (relPath === 'index.css' || relPath.endsWith('/index.css')) &&
          /autofill/i.test(selector) &&
          val.includes('1000px') &&
          val.includes('inset');
        if (!isIndexAutofill && /!important/i.test(decl)) {
          violations.R05++;
        }
      }

      if (prop === 'filter' || prop === '-webkit-filter') {
        const cleanVal = val.replace(/!important/gi, '').trim();
        if (/drop-shadow\s*\(/i.test(cleanVal)) {
          violations.R04++;
        }
        if (/!important/i.test(decl) && /--drop-shadow-/i.test(val)) {
          violations.R05++;
        }
      }

      // R08: gap, row-gap, column-gap en px fuera de escala (captura enteros y decimales)
      if (prop === 'gap' || prop === 'row-gap' || prop === 'column-gap') {
        const cleanVal = stripVarFunctions(val.replace(/!important/gi, '').trim());
        const pxMatches = cleanVal.match(/(\d+(?:\.\d+)?)px/gi);
        if (pxMatches) {
          let hasInvalidGap = false;
          for (const pxStr of pxMatches) {
            const num = parseFloat(pxStr.replace(/px$/i, ''));
            if (!GAPS_PERMITIDOS.has(num)) {
              hasInvalidGap = true;
              break;
            }
          }
          if (hasInvalidGap) {
            violations.R08++;
          }
        }
      }
    }
  }

  // R14: Reglas específicas para SegmentedControl.module.css
  if (isSegmentedControl) {
    let r14Count = 0;
    // transform
    if (/(?:^|[;\s])transform\s*:/i.test(cleanContent)) r14Count++;
    // !important
    if (/!important/i.test(cleanContent)) r14Count++;
    // margen negativo
    if (/(?:^|[;\s])margin(?:-[a-z]+)?\s*:[^;}]*-\d/i.test(cleanContent)) r14Count++;
    // z-index
    if (/(?:^|[;\s])z-index\s*:/i.test(cleanContent)) r14Count++;
    // box-shadow que no sea var(--elevation-pill)
    const bsMatches = cleanContent.match(/(?:^|[;\s])box-shadow\s*:\s*([^;!}]+)/gi);
    if (bsMatches) {
      for (const bs of bsMatches) {
        const val = bs.replace(/box-shadow\s*:\s*/i, '').trim();
        if (val !== 'var(--elevation-pill)' && val !== 'none') {
          r14Count++;
        }
      }
    }
    violations.R14 = r14Count;
  }

  // R15: @media con (min|max)-(width|height) cuyo valor en px no está en la escala permitida
  const esHeaderLayout =
    relPath === ARCHIVO_CORTE_HEADER || relPath === `src/${ARCHIVO_CORTE_HEADER}`;
  const mediaCondRegex = /@media\s+([^{]+)\{/g;
  let mMatch;
  while ((mMatch = mediaCondRegex.exec(cleanContent)) !== null) {
    const cond = mMatch[1];
    const pxRegex = /(?:min|max)-(?:width|height)\s*:\s*(\d+(?:\.\d+)?)px/gi;
    let pMatch;
    while ((pMatch = pxRegex.exec(cond)) !== null) {
      const val = parseFloat(pMatch[1]);
      if (esHeaderLayout && BREAKPOINTS_HEADER_EXTRA.has(val)) continue;
      if (!BREAKPOINTS_PERMITIDOS.has(val)) {
        violations.R15++;
      }
    }
  }

  // R16: text-overflow: ellipsis o overflow: hidden dentro de .label, .description o .pill en SegmentedControl.module.css
  if (isSegmentedControl) {
    const blocks = parseCssBlocks(cleanContent);
    for (const b of blocks) {
      if (/(?:^|[,\s])\.(?:label|description|pill)\b/.test(b.selector)) {
        const toMatches = b.body.match(/text-overflow\s*:\s*ellipsis/gi);
        if (toMatches) violations.R16 += toMatches.length;
        const ovMatches = b.body.match(/overflow(?:-[xy])?\s*:\s*hidden/gi);
        if (ovMatches) violations.R16 += ovMatches.length;
      }
    }
  }

  // R17: width: <N>px !important o max-width: <N>px !important con N >= 300 en cualquier CSS
  const r17Regex = /(?:^|[;\s])(?:width|max-width)\s*:\s*(\d+)px\s*!important/gi;
  let r17Match;
  while ((r17Match = r17Regex.exec(cleanContent)) !== null) {
    const pxVal = parseInt(r17Match[1], 10);
    if (pxVal >= 300) {
      violations.R17++;
    }
  }

  // R18 & R19 con contador de llaves (parseCssBlocks)
  const cssBlocks = parseCssBlocks(cleanContent);
  for (const block of cssBlocks) {
    const sel = block.selector;
    if (sel.startsWith('@keyframes') || sel.startsWith('@font-face')) continue;

    // Declaraciones dentro del cuerpo del bloque
    const declarations = block.body.split(';');
    for (const rawDecl of declarations) {
      const decl = rawDecl.trim();
      if (!decl) continue;
      const colonIdx = decl.indexOf(':');
      if (colonIdx === -1) continue;
      const prop = decl.substring(0, colonIdx).trim().toLowerCase();
      const val = decl.substring(colonIdx + 1).trim();

      // R18: height o min-height en px >= 120 dentro de selectores con Step, slide, slidesContainer, modalRoot o formBody
      // Excluir billeteraSelectWrap, tarjetaSelectWrap, cropArea y cropCanvas con comprobación por nombre de clase
      if (prop === 'height' || prop === 'min-height') {
        const matchesSelector = /(?:Step|slide|slidesContainer|modalRoot|formBody)/i.test(sel);
        const isExcluded = /(?:billeteraSelectWrap|tarjetaSelectWrap|cropArea|cropCanvas)/.test(sel);
        if (matchesSelector && !isExcluded) {
          const pxMatches = val.match(/\b(\d+)px\b/g);
          if (pxMatches) {
            for (const pxStr of pxMatches) {
              const num = parseInt(pxStr.replace('px', ''), 10);
              if (num >= 120) {
                violations.R18++;
              }
            }
          }
        }
      }

      // R19: unidad vh (no dvh) en height, min-height o max-height de cualquier CSS
      if (prop === 'height' || prop === 'min-height' || prop === 'max-height') {
        if (/(?<![dsl])vh\b/i.test(val)) {
          violations.R19++;
        }
      }
    }
  }


  // R20: Espaciado no canónico en CSS de modales/hojas
  const isModalCss = /(?:Modal|Dialog|Sheet|Drawer)/i.test(relPath);
  if (isModalCss && !relPath.endsWith('Modal.module.css')) {
    const modalBlocks = parseCssBlocks(cleanContent);
    const targetSelectorRegex = /(?:form|field|group|seccion|section|block|bloque|fila|body|content|contenido)/i;
    for (const b of modalBlocks) {
      if (targetSelectorRegex.test(b.selector)) {
        const decls = b.body.split(';');
        for (const rawDecl of decls) {
          const decl = rawDecl.trim();
          if (!decl) continue;
          const colonIdx = decl.indexOf(':');
          if (colonIdx === -1) continue;
          const prop = decl.substring(0, colonIdx).trim().toLowerCase();
          const val = decl.substring(colonIdx + 1).trim();
          if (['margin-top', 'margin-bottom', 'gap', 'row-gap'].includes(prop)) {
            // Permitir vars oficiales y 0
            if (val.includes('var(--modal-') || val.includes('var(--space-') || val === '0' || val === '0px' || val === 'none') {
              continue;
            }
            const pxMatches = val.match(/(\d+)px/g);
            if (pxMatches) {
              for (const pxStr of pxMatches) {
                const num = parseInt(pxStr.replace('px', ''), 10);
                if (![0, 8, 16, 24].includes(num)) {
                  violations.R20++;
                }
              }
            }
          }
        }
      }
    }
  }

  // R21: Contenedor con overflow que recorta y padding 0 en ejes donde hijos/descendientes inmediatos usan sombras elevadas sin margen de respiro
  const overflowBlocks = parseCssBlocks(cleanContent).filter(
    (b) => !b.selector.startsWith('@') && !b.body.includes('{'),
  );
  violations.R21 += checkOverflowShadowClipping(overflowBlocks);

  // R23: Selectores de carrusel / card de billetera fuera de Modal base y BilleteraCard/RealCardPreview
  const isAllowedR23 = relPath.endsWith('Modal.module.css') ||
                       relPath.endsWith('BilleteraCard.module.css') ||
                       relPath.endsWith('RealCardPreview.module.css') ||
                       relPath.endsWith('RealCardPreview.css');
  if (!isAllowedR23) {
    const r23Matches = cleanContent.match(/\.billeterasCarousel|\.billeteraSelectWrap|\.tarjetaSelectWrap|:global\(\.wc|:global\(\.chip/g);
    if (r23Matches) {
      violations.R23 = r23Matches.length;
    }
  }

  // Reglas de Fase fv3o (alcance extendido de decisión 3: ui/, layout/, components/ y pages/ salvo admin, SegmentedControl y BalanceCard)
  const isExcludedDecision3 = relPath.startsWith('pages/admin/') ||
                              relPath.startsWith('pages\\admin\\') ||
                              relPath.startsWith('pages/AdminPage.') ||
                              relPath.startsWith('pages\\AdminPage.') ||
                              relPath.includes('SegmentedControl') ||
                              relPath.includes('BalanceCard');
  const isInScopeDecision3 = !isExcludedDecision3;

  if (isInScopeDecision3) {
    // R28: outline: none o 0 sin indicador visible en el mismo selector base
    const blocks = parseCssBlocks(cleanContent);
    for (const b of blocks) {
      if (/(?:^|[;\s])outline\s*:\s*(?:none|0)(?:[;\s]|$)/i.test(b.body)) {
        const cleanSel = b.selector.replace(/\/\*[\s\S]*?\*\//g, '').trim();
        const baseSel = cleanSel.replace(/:[a-zA-Z0-9_-]+(\([^)]*\))?/g, '').trim();
        let hasFocusIndicator = false;
        if (cleanContent.includes('focus-ring') || cleanContent.includes(':focus-within')) {
          hasFocusIndicator = true;
        } else {
          for (const other of blocks) {
            const otherSel = other.selector.replace(/\/\*[\s\S]*?\*\//g, '').trim();
            if (otherSel.includes(baseSel) && (otherSel.includes(':focus') || otherSel.includes(':focus-visible'))) {
              if (/(?:box-shadow|border(?:-[a-z]+)?|outline)\s*:/i.test(other.body)) {
                hasFocusIndicator = true;
                break;
              }
            }
          }
        }
        if (!hasFocusIndicator) {
          violations.R28++;
        }
      }
    }

    // R29: transition: all o transition-property: all en componentes o páginas del alcance
    const r29Matches = cleanContent.match(/(?:transition|transition-property)\s*:\s*all\b/gi);
    if (r29Matches) {
      violations.R29 += r29Matches.length;
    }

    // R30: animation o transition sin cobertura por @media (prefers-reduced-motion: reduce)
    const strippedMotion = cleanContent
      .replace(/animation\s*:\s*none(?:\s*!important)?/gi, '')
      .replace(/transition\s*:\s*none(?:\s*!important)?/gi, '');
    const hasActiveMotion = /(?:transition\s*:\s*(?!0s\b|0ms\b)[^;]+|animation\s*:\s*[^;]+)/i.test(strippedMotion);
    if (hasActiveMotion) {
      const hasReducedMotion = /@media[^{]*prefers-reduced-motion/i.test(cleanContent);
      if (!hasReducedMotion) {
        violations.R30++;
      }
    }

    // R31: regla :hover con transform/scale/translate fuera de @media (hover: hover)
    violations.R31 += checkHoverTransformOutsideMedia(cleanContent);
  }

  // R35: Margen o padding perimetral redundante en módulos de páginas (pages/app/**, incluyendo Tab*.module.css)
  // y espaciadores ::after en contenedores de página que dupliquen el despeje del shell AppLayout.
  const isAppModuleCss = relPath.startsWith('pages/app/') || relPath.startsWith('pages\\app\\');

  if (isAppModuleCss) {
    const blocks = parseCssBlocks(cleanContent);
    for (const b of blocks) {
      const sel = b.selector.toLowerCase();
      // 1. Prohibir padding-bottom con safe-area-inset-bottom en cualquier archivo bajo pages/app/**
      //    (excluye overlays/modales/hojas o elementos fixed/sticky que gestionan su propia área segura)
      if (
        /padding-bottom\s*:[^;]*env\s*\(\s*safe-area-inset-bottom/i.test(b.body) &&
        !/position\s*:\s*(?:fixed|sticky)\b/i.test(b.body) &&
        !/(?:modal|drawer|sheet|overlay|backdrop|dropdown|popover)/i.test(sel)
      ) {
        violations.R35++;
      }
      // 2. Prohibir espaciadores ::after con height >= 16px en contenedores de página
      if (/^\.(?:page|root|container|sections|content|layout|wrapper|tabcontent)[^{]*::after\b/.test(sel)) {
        const hMatch = b.body.match(/(?:^|[;\s])height\s*:\s*([^;!}]+)/i);
        if (hMatch) {
          const hVal = hMatch[1].trim();
          const pxM = hVal.match(/(\d+(?:\.\d+)?)px/i);
          if ((pxM && parseFloat(pxM[1]) >= 16) || /safe-area-inset-bottom/i.test(hVal)) {
            violations.R35++;
          }
        }
      }
      // 3. Selectores de raíz de página o contenedores perimetrales
      if (/^\.(?:page|root|container|sections)\b/.test(sel)) {
        // Prohibir max-width con centrado automático en raíz que rompa alineación
        if (/max-width\s*:\s*\d+px/i.test(b.body) && /margin\s*:\s*0\s+auto/i.test(b.body)) {
          violations.R35++;
        }
        // Prohibir padding-inline en raíz de página (duplica márgenes perimetrales del shell)
        if (/padding-inline\s*:/i.test(b.body)) {
          violations.R35++;
        }
      }
    }
  }

  // R37: Botones de cerrar / descartar en paneles, modales, sheets o drawers deben ser circulares (border-radius: 50% o 9999px)
  const isTargetR37 = relPath.startsWith('pages/app/') || relPath.startsWith('pages\\app\\') ||
                      relPath.startsWith('components/') || relPath.startsWith('components\\');
  if (isTargetR37) {
    const blocks = parseCssBlocks(cleanContent);
    for (const b of blocks) {
      const sel = b.selector;
      if (/\b(?:sideMenuCloseBtn|closeBtn|closeButton|sheetCloseBtn|modalCloseBtn)\b/i.test(sel)) {
        if (!sel.includes(':hover') && !sel.includes(':active') && !sel.includes(':focus') && !sel.includes(':disabled')) {
          const isTextButton = /padding\s*:\s*[^;]*\d+(?:\.\d+)?(?:rem|px)\s+\d+(?:\.\d+)?(?:rem|px)/i.test(b.body);
          if (!isTextButton) {
            const brMatch = b.body.match(/border-radius\s*:\s*([^;]+);/i);
            if (brMatch) {
              const val = brMatch[1].trim();
              const isCircular = /^(?:50%|9999px|999px|var\(--radius-full\))$/i.test(val);
              if (!isCircular) {
                violations.R37++;
              }
            }
          }
        }
      }
    }
  }

  // R38: Prohibido declarar botones o selectores ad-hoc de colapso/expandir (debe usarse el componente CollapseToggle)
  const isTargetR38Css = (relPath.startsWith('pages/app/') || relPath.startsWith('pages\\app\\') ||
                          relPath.startsWith('components/') || relPath.startsWith('components\\')) &&
                         !relPath.includes('CollapseToggle');
  if (isTargetR38Css) {
    const blocks = parseCssBlocks(cleanContent);
    for (const b of blocks) {
      if (/\b(?:toggleCollapseBtn|collapseBtn|toggleChevron|cicloHeaderActions)\b/i.test(b.selector)) {
        violations.R38++;
      }
    }
  }

  // R39: Botones icon-only 100% circulares (border-radius: 50%/9999px) y botones estándar sin recuadros (border: none/0)
  const normRel = relPath.replace(/\\/g, '/');
  const isR39IconButtonFile = normRel.endsWith('components/ui/IconButton/IconButton.module.css');
  const isR39BorderExemptFile =
    normRel.endsWith('components/ui/Button/Button.module.css') ||
    normRel.endsWith('components/ui/SegmentedControl.module.css') ||
    normRel.endsWith('components/ui/SelectInput/SelectInput.module.css') ||
    normRel.endsWith('components/ui/DateInput/DateInput.module.css') ||
    normRel.endsWith('components/ui/TimeInput/TimeInput.module.css') ||
    normRel.endsWith('components/ui/ColorPicker/ColorPicker.module.css') ||
    normRel.endsWith('components/ui/PhoneCountrySelect/PhoneCountrySelect.module.css') ||
    normRel.endsWith('components/ui/CategoriaSelector/CategoriaSelector.module.css') ||
    normRel.endsWith('components/ui/MontoInput/MontoInput.module.css') ||
    normRel.endsWith('components/ui/AyudaBoton/AyudaBoton.module.css') ||
    normRel.endsWith('components/ui/ThemeToggle/ThemeToggle.module.css') ||
    normRel.endsWith('components/dashboard/BalanceCard/BalanceCard.module.css') ||
    normRel.endsWith('components/mock/WppChatMockup/WppChatMockup.module.css') ||
    normRel.endsWith('pages/admin/AnimacionPreviewPage.module.css');

  // Clases especializadas de selección/tarjeta/superficie que NO son botones de acción estándar
  const R39_SPECIAL_CONTROL_RE =
    /\.(?:otraBtn|viewTileBtn|planCustomBtn|toggleBtn|backActionBtn|mobileBackBtn|catBtn|presetBtn|pickerCard|settingCard)\b/;

  const r39Blocks = parseCssBlocks(cleanContent);
  for (const b of r39Blocks) {
    const sel = b.selector;
    if (sel.startsWith('@') || sel.includes(':hover') || sel.includes(':active') || sel.includes(':focus') || sel.includes(':disabled') || sel.includes('::')) {
      continue;
    }

    // Parte A: IconButton y botones estrictamente icon-only deben tener border-radius circular (50% / 9999px)
    const isIconOnlySelector =
      isR39IconButtonFile
        ? /\.(?:iconBtn|ghost|subtle|dangerGhost|close)\b/.test(sel)
        : /\.(?:iconBtn|closeBtn|closeButton|backIconBtn|deleteIconBtn|editIconBtn|clearIconBtn|dismissBtn|removeBtn|eyeBtn|kebabBtn)\b/i.test(sel);

    if (isIconOnlySelector && !isR39BorderExemptFile) {
      const isTextButton = /padding\s*:\s*[^;]*\d+(?:\.\d+)?(?:rem|px)\s+\d+(?:\.\d+)?(?:rem|px)/i.test(b.body);
      if (!isTextButton) {
        const brMatch = b.body.match(/(?:^|[;\s])border-radius\s*:\s*([^;!}]+)/i);
        if (brMatch) {
          const val = brMatch[1].trim();
          const isCircular = /^(?:50%|9999px|999px|var\(--radius-full\))$/i.test(val);
          if (!isCircular) {
            violations.R39++;
          }
        }
      }
    }

    // Parte B: Clases de botones estándar (*Btn / *Button) sin recuadro (border distinto de none/0)
    if (!isR39BorderExemptFile && /\.[a-zA-Z0-9_-]*(?:Btn|Button)\b/.test(sel) && !R39_SPECIAL_CONTROL_RE.test(sel)) {
      const borderMatch = b.body.match(/(?:^|[;\s])border\s*:\s*([^;!}]+)/i);
      if (borderMatch) {
        const val = borderMatch[1].replace(/!important/gi, '').trim();
        const isBorderless = /^(?:none|0|0px|0\s+none)$/i.test(val);
        if (!isBorderless) {
          violations.R39++;
        }
      }
    }
  }

  // R41 (parte CSS): R41.1 flex+ellipsis, R41.2 overflow-x/y y scrollers horizontales, R41.3 z-index en paneles fixed de components/ui
  violations.R41 += checkR41Css(normRel, content);

  // R42 (parte CSS): R42.1 paridad .dark + [data-theme="dark"], R42.2 cero colores literales UI
  violations.R42 += checkR42Css(normRel, content);

  // R43 (parte CSS): R43.1 escala en padding*/margin*, R43.2 interlineado jerárquico, R43.4 Thumb Room >= 8px
  violations.R43 += checkR43Css(normRel, content);

  // R44 (parte CSS): R44.4 bordes WCAG --border-control en inputs/triggers en reposo y prohibición de --border-strong
  violations.R44 += checkR44Css(normRel, content);

  // R45: Tokens obligatorios de duración (--motion-*) y curva (--ease-*) en transition* y animation*
  violations.R45 += checkR45Css(normRel, content);

  // R46: Prohibido animar propiedades de layout y propiedades discretas (font-weight)
  violations.R46 += checkR46Css(normRel, content);

  // R47 (parte por archivo): Cobertura completa de @media (prefers-reduced-motion: reduce)
  violations.R47 += checkR47ReducedMotionCss(normRel, content);

  // R50: Cero bordes visibles en botones, chips y tarjetas de categorías/subcategorías
  violations.R50 += checkR50Css(normRel, cleanContent);

  // R51 (parte CSS): Unificación Global de Botones en Modal.module.css y Button.module.css
  violations.R51 += checkR51Css(normRel, cleanContent);

  // R54 (parte CSS): Prohibido z-index numérico literal en bloques con position: fixed
  violations.R54 += checkR54FixedZIndexCss(normRel, content);

  // R55: Prohibido justify-content: center sin safe en bloques CSS scrolleables
  violations.R55 += checkR55ScrollableSafeCenterCss(normRel, content);

  return violations;
}

// Helper para R21: evalúa padding/margin por eje y detecta recorte de sombras elevadas en hijos/descendientes inmediatos
function splitCssTokens(val) {
  const tokens = [];
  let cur = '';
  let depth = 0;
  for (let i = 0; i < val.length; i++) {
    const ch = val[i];
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;
    if (/\s/.test(ch) && depth === 0) {
      if (cur) {
        tokens.push(cur);
        cur = '';
      }
    } else {
      cur += ch;
    }
  }
  if (cur) tokens.push(cur);
  return tokens;
}

function isZeroLengthToken(tok) {
  return /^0(?:\.0+)?(?:px|rem|em|%|vw|vh|dvh|cqi)?$/i.test(tok.trim());
}

function getBoxSpacingByAxis(body, propPrefix) {
  let hasX = false;
  let hasY = false;
  const decls = body.split(';');
  for (const rawDecl of decls) {
    const decl = rawDecl.trim();
    if (!decl) continue;
    const colonIdx = decl.indexOf(':');
    if (colonIdx === -1) continue;
    const prop = decl.substring(0, colonIdx).trim().toLowerCase();
    const val = decl.substring(colonIdx + 1).replace(/!important/gi, '').trim();
    if (!val) continue;

    if (prop === propPrefix || (propPrefix === 'padding' && prop === 'scroll-padding')) {
      const toks = splitCssTokens(val);
      if (toks.length === 1) {
        const nz = !isZeroLengthToken(toks[0]);
        hasX = nz;
        hasY = nz;
      } else if (toks.length === 2) {
        hasY = !isZeroLengthToken(toks[0]);
        hasX = !isZeroLengthToken(toks[1]);
      } else if (toks.length === 3) {
        hasY = !isZeroLengthToken(toks[0]) || !isZeroLengthToken(toks[2]);
        hasX = !isZeroLengthToken(toks[1]);
      } else if (toks.length >= 4) {
        hasY = !isZeroLengthToken(toks[0]) || !isZeroLengthToken(toks[2]);
        hasX = !isZeroLengthToken(toks[1]) || !isZeroLengthToken(toks[3]);
      }
    } else if (
      prop === `${propPrefix}-inline` ||
      prop === `${propPrefix}-inline-start` ||
      prop === `${propPrefix}-inline-end` ||
      prop === `${propPrefix}-left` ||
      prop === `${propPrefix}-right` ||
      (propPrefix === 'padding' && prop === 'scroll-padding-inline')
    ) {
      const toks = splitCssTokens(val);
      if (toks.some((t) => !isZeroLengthToken(t))) hasX = true;
    } else if (
      prop === `${propPrefix}-block` ||
      prop === `${propPrefix}-block-start` ||
      prop === `${propPrefix}-block-end` ||
      prop === `${propPrefix}-top` ||
      prop === `${propPrefix}-bottom` ||
      (propPrefix === 'padding' && prop === 'scroll-padding-block')
    ) {
      const toks = splitCssTokens(val);
      if (toks.some((t) => !isZeroLengthToken(t))) hasY = true;
    }
  }
  return { hasX, hasY };
}

function hasContainClipping(body) {
  const m = body.match(/(?:^|[;\s])contain\s*:\s*([^;!}]+)/i);
  if (!m) return false;
  const val = m[1].trim().toLowerCase();
  if (val === 'none') return false;
  return /\b(?:paint|strict|content)\b/.test(val);
}

function checkOverflowShadowClipping(blocks) {
  let count = 0;
  // B-08: cubrir toda la escala --elevation-* (incluyendo xs, sheet, floating-* y atmospheric)
  const elevatedShadowRe =
    /(?:^|[;\s])box-shadow\s*:[^;]*var\(\s*--elevation-(?:xs|sm|md|lg|xl|sheet|pill|selection[a-z-]*|floating-nav|floating-pill(?:-dragging)?|atmospheric)\s*\)/i;
  const overflowAllRe = /(?:^|[;\s])overflow\s*:\s*(?:hidden|auto|scroll|clip)(?=[;\s;!}]|$)/i;
  const overflowXRe = /(?:^|[;\s])overflow-x\s*:\s*(?:hidden|auto|scroll|clip)(?=[;\s;!}]|$)/i;
  const overflowYRe = /(?:^|[;\s])overflow-y\s*:\s*(?:hidden|auto|scroll|clip)(?=[;\s;!}]|$)/i;

  // Combinar propiedades por selector normalizado para evaluar padding real de cada contenedor
  const paddingBySelector = new Map();
  for (const b of blocks) {
    const pad = getBoxSpacingByAxis(b.body, 'padding');
    for (const rawSel of b.selector.split(',')) {
      const sel = rawSel.trim();
      if (!sel) continue;
      const prev = paddingBySelector.get(sel) || { hasX: false, hasY: false };
      paddingBySelector.set(sel, {
        hasX: prev.hasX || pad.hasX,
        hasY: prev.hasY || pad.hasY,
      });
    }
  }

  const flaggedPairs = new Set();

  for (const b of blocks) {
    const clipsAll = overflowAllRe.test(b.body) || hasContainClipping(b.body);
    const clipsX = clipsAll || overflowXRe.test(b.body);
    const clipsY = clipsAll || overflowYRe.test(b.body);
    if (!clipsX && !clipsY) continue;

    for (const rawParentSel of b.selector.split(',')) {
      const parentSel = rawParentSel.trim();
      if (
        !parentSel ||
        parentSel.includes('html') ||
        parentSel.includes('body') ||
        parentSel.includes(':root') ||
        parentSel.includes('::')
      ) {
        continue;
      }

      const pad = paddingBySelector.get(parentSel) || { hasX: false, hasY: false };
      const zeroX = clipsX && !pad.hasX;
      const zeroY = clipsY && !pad.hasY;
      if (!zeroX && !zeroY) continue;

      // Buscar hijos directos o descendientes inmediatos en el mismo CSS con sombras elevadas sin margen de respiro
      for (const childBlock of blocks) {
        if (!elevatedShadowRe.test(childBlock.body)) continue;
        const childMargin = getBoxSpacingByAxis(childBlock.body, 'margin');

        for (const rawChildSel of childBlock.selector.split(',')) {
          const childSel = rawChildSel.trim();
          const isDirectOrImmediateDescendant =
            childSel.startsWith(`${parentSel} > `) ||
            childSel.startsWith(`${parentSel}>`) ||
            (childSel.startsWith(`${parentSel} `) &&
              !childSel.slice(parentSel.length + 1).trim().includes(' '));

          if (!isDirectOrImmediateDescendant) continue;

          const clipsChildX = zeroX && !childMargin.hasX;
          const clipsChildY = zeroY && !childMargin.hasY;
          if (clipsChildX || clipsChildY) {
            const key = `${parentSel} => ${childSel}`;
            if (!flaggedPairs.has(key)) {
              flaggedPairs.add(key);
              count++;
            }
          }
        }
      }
    }
  }

  return count;
}

// Parser de bloques CSS preservando comentarios crudos (para validar /* scroll-pad-ok: ... */)
function parseRawCssBlocks(css) {
  const blocks = [];
  const n = css.length;
  let i = 0;

  while (i < n) {
    // Buscar llave de apertura ignorando comentarios /* ... */
    let braceOpen = -1;
    let k = i;
    while (k < n) {
      if (css[k] === '/' && css[k + 1] === '*') {
        const end = css.indexOf('*/', k + 2);
        k = end === -1 ? n : end + 2;
        continue;
      }
      if (css[k] === '{') {
        braceOpen = k;
        break;
      }
      k++;
    }
    if (braceOpen === -1) break;

    const rawSelector = css.substring(i, braceOpen);
    const selector = stripCssComments(rawSelector).trim();
    let depth = 1;
    let j = braceOpen + 1;
    while (j < n && depth > 0) {
      if (css[j] === '/' && css[j + 1] === '*') {
        const end = css.indexOf('*/', j + 2);
        j = end === -1 ? n : end + 2;
        continue;
      }
      if (css[j] === '{') depth++;
      else if (css[j] === '}') depth--;
      j++;
    }
    const rawBody = css.substring(braceOpen + 1, j - 1);
    const cleanBody = stripCssComments(rawBody);
    const isLeaf = !cleanBody.includes('{');
    if (isLeaf && !selector.startsWith('@')) {
      blocks.push({ selector, rawBody, cleanBody });
    } else if (!isLeaf) {
      blocks.push(...parseRawCssBlocks(rawBody));
    }
    i = j;
  }

  return blocks;
}

// Evalúa un token de longitud CSS en px para R41.2 (retorna null si es variable/función no cero)
function evalCssLengthPx(tok) {
  const t = tok.trim();
  if (isZeroLengthToken(t)) return 0;
  const pxM = t.match(/^(-?[\d.]+)px$/i);
  if (pxM) return parseFloat(pxM[1]);
  const remM = t.match(/^(-?[\d.]+)(?:rem|em)$/i);
  if (remM) return parseFloat(remM[1]) * 16;
  // Tokens o expresiones fluidas (var(--modal-pad-x), clamp(...), max(...)) con valor positivo
  if (/^(?:var|calc|clamp|min|max)\s*\(/i.test(t)) return 16;
  return null;
}

function getInlinePaddingAndScrollPadding(cleanBody) {
  let leftPx = 0;
  let rightPx = 0;
  let hasScrollPadInline = false;

  const decls = cleanBody.split(';');
  for (const rawDecl of decls) {
    const decl = rawDecl.trim();
    if (!decl) continue;
    const colonIdx = decl.indexOf(':');
    if (colonIdx === -1) continue;
    const prop = decl.substring(0, colonIdx).trim().toLowerCase();
    const val = decl.substring(colonIdx + 1).replace(/!important/gi, '').trim();
    if (!val) continue;

    if (prop === 'padding') {
      const toks = splitCssTokens(val);
      if (toks.length === 1) {
        const v = evalCssLengthPx(toks[0]) ?? 0;
        leftPx = v;
        rightPx = v;
      } else if (toks.length === 2 || toks.length === 3) {
        const v = evalCssLengthPx(toks[1]) ?? 0;
        leftPx = v;
        rightPx = v;
      } else if (toks.length >= 4) {
        rightPx = evalCssLengthPx(toks[1]) ?? 0;
        leftPx = evalCssLengthPx(toks[3]) ?? 0;
      }
    } else if (prop === 'padding-inline') {
      const toks = splitCssTokens(val);
      if (toks.length === 1) {
        const v = evalCssLengthPx(toks[0]) ?? 0;
        leftPx = v;
        rightPx = v;
      } else if (toks.length >= 2) {
        leftPx = evalCssLengthPx(toks[0]) ?? 0;
        rightPx = evalCssLengthPx(toks[1]) ?? 0;
      }
    } else if (prop === 'padding-left' || prop === 'padding-inline-start') {
      leftPx = evalCssLengthPx(val) ?? 0;
    } else if (prop === 'padding-right' || prop === 'padding-inline-end') {
      rightPx = evalCssLengthPx(val) ?? 0;
    } else if (
      prop === 'scroll-padding-inline' ||
      prop === 'scroll-padding-inline-start' ||
      prop === 'scroll-padding-inline-end' ||
      prop === 'scroll-padding-left' ||
      prop === 'scroll-padding-right'
    ) {
      const toks = splitCssTokens(val);
      if (toks.some((t) => !isZeroLengthToken(t))) {
        hasScrollPadInline = true;
      }
    } else if (prop === 'scroll-padding') {
      const toks = splitCssTokens(val);
      if (toks.length === 1 && !isZeroLengthToken(toks[0])) {
        hasScrollPadInline = true;
      } else if (toks.length >= 2 && !isZeroLengthToken(toks[1])) {
        hasScrollPadInline = true;
      }
    }
  }

  return { leftPx, rightPx, hasScrollPadInline };
}

// Helper R41 (parte CSS): R41.1, R41.2 y parte CSS de R41.3
function checkR41Css(normRel, content) {
  let count = 0;
  const blocks = parseRawCssBlocks(content);
  const isUiComponentCss = normRel.startsWith('components/ui/');

  for (const b of blocks) {
    const sel = b.selector;
    const body = b.cleanBody;

    // R41.1: Prohibir display: flex | inline-flex combinado con text-overflow: ellipsis en el mismo bloque
    const hasFlex = /(?:^|[;\s])display\s*:\s*(?:inline-)?flex(?=[;\s!}]|$)/i.test(body);
    const hasEllipsis = /(?:^|[;\s])text-overflow\s*:\s*ellipsis(?=[;\s!}]|$)/i.test(body);
    if (hasFlex && hasEllipsis) {
      count++;
    }

    // R41.2a: Prohibir overflow-x: auto|scroll|hidden junto con overflow-y: visible en el mismo bloque
    const hasOverflowXClip = /(?:^|[;\s])overflow-x\s*:\s*(?:auto|scroll|hidden)(?=[;\s!}]|$)/i.test(body);
    const hasOverflowYVisible = /(?:^|[;\s])overflow-y\s*:\s*visible(?=[;\s!}]|$)/i.test(body);
    if (hasOverflowXClip && hasOverflowYVisible) {
      count++;
    }

    // R41.2b: Scrollers horizontales (overflow-x: auto|scroll) fuera de tablas y [data-modal-carousel]
    // deben declarar padding-inline >= 6px y scroll-padding-inline explícito (salvo /* scroll-pad-ok: <motivo> */)
    const hasHorizontalScroll = /(?:^|[;\s])overflow-x\s*:\s*(?:auto|scroll)(?=[;\s!}]|$)/i.test(body);
    if (hasHorizontalScroll) {
      const isTableScroller = /table/i.test(sel);
      const isModalCarousel = /data-modal-carousel/i.test(sel);
      const scrollPadOkMatch = /\/\*\s*scroll-pad-ok\s*:\s*([^*/]+?)\s*\*\//.exec(b.rawBody);
      const hasValidScrollPadOk = Boolean(scrollPadOkMatch && scrollPadOkMatch[1].trim().length >= 15);
      if (!isTableScroller && !isModalCarousel && !hasValidScrollPadOk) {
        const info = getInlinePaddingAndScrollPadding(body);
        if (info.leftPx < 6 || info.rightPx < 6 || !info.hasScrollPadInline) {
          count++;
        }
      }
    }

    // R41.3 (parte CSS): en src/components/ui/**, todo .panel/.popover con position: fixed exige z-index: var(--z-popover-top)
    if (isUiComponentCss && /\.(?:panel|popover)\b/.test(sel)) {
      const isFixed = /(?:^|[;\s])position\s*:\s*fixed(?=[;\s!}]|$)/i.test(body);
      if (isFixed) {
        const hasPopoverTopZ = /(?:^|[;\s])z-index\s*:\s*var\(\s*--z-popover-top\s*\)/i.test(body);
        if (!hasPopoverTopZ) {
          count++;
        }
      }
    }
  }

  return count;
}

// Caché en memoria de contenido CSS leído durante una corrida de auditoría
const cssFileCache = new Map();

function readCssCached(absPath) {
  let cached = cssFileCache.get(absPath);
  if (cached === undefined) {
    cached = fs.existsSync(absPath) ? fs.readFileSync(absPath, 'utf-8') : null;
    cssFileCache.set(absPath, cached);
  }
  return cached;
}

// Resuelve todos los archivos CSS importados por un TSX (siguiendo @import './*.css' anidados)
function resolveImportedCssFiles(tsxFilePath, sf) {
  const visited = new Set();
  const queue = [];
  for (const st of sf.statements) {
    if (ts.isImportDeclaration(st) && st.moduleSpecifier && ts.isStringLiteral(st.moduleSpecifier)) {
      const mod = st.moduleSpecifier.text;
      if (mod.endsWith('.css')) {
        queue.push(path.resolve(path.dirname(tsxFilePath), mod));
      }
    }
  }

  const contents = [];
  while (queue.length > 0) {
    const absPath = queue.shift();
    if (!absPath || visited.has(absPath)) continue;
    const cssText = readCssCached(absPath);
    if (cssText === null) continue;
    visited.add(absPath);
    contents.push(cssText);

    // Seguir @import relativos (ej. *.parte1.css, *.parte2.css)
    const importRe = /@import\s+['"]([^'"]+\.css)['"]\s*;/g;
    let m;
    while ((m = importRe.exec(cssText)) !== null) {
      queue.push(path.resolve(path.dirname(absPath), m[1]));
    }
  }

  return contents;
}

// Extrae nombres de clase de CSS Module (styles.foo / styles['foo']) de un atributo className en TSX
function extractStyleClassNames(classAttr, sf) {
  const names = new Set();
  if (!classAttr || !classAttr.initializer) return names;
  const text = classAttr.initializer.getText(sf);
  let m;
  const dotRe = /\bstyles\.([a-zA-Z0-9_-]+)/g;
  while ((m = dotRe.exec(text)) !== null) {
    names.add(m[1]);
  }
  const bracketRe = /\bstyles\[\s*['"]([a-zA-Z0-9_-]+)['"]\s*\]/g;
  while ((m = bracketRe.exec(text)) !== null) {
    names.add(m[1]);
  }
  return names;
}

// Construye mapa por clase CSS para cruzar AST TSX <-> CSS en R21 y R41.3
function buildCssClassMetadata(cssContents) {
  const classInfo = new Map();
  const overflowAllRe = /(?:^|[;\s])overflow\s*:\s*(?:hidden|auto|scroll|clip)(?=[;\s;!}]|$)/i;
  const overflowXRe = /(?:^|[;\s])overflow-x\s*:\s*(?:hidden|auto|scroll|clip)(?=[;\s;!}]|$)/i;
  const overflowYRe = /(?:^|[;\s])overflow-y\s*:\s*(?:hidden|auto|scroll|clip)(?=[;\s;!}]|$)/i;
  const selectionOrPillShadowRe =
    /(?:^|[;\s])box-shadow\s*:[^;]*var\(\s*(?:--elevation-(?:selection[a-z-]*|pill)|--focus-ring)\s*\)/i;
  const elevatedCardShadowRe =
    /(?:^|[;\s])box-shadow\s*:[^;]*var\(\s*--elevation-(?:sm|md|lg)\s*\)/i;
  const viewportShellRe =
    /(?:^|[;\s])min-height\s*:\s*100d?vh\b|(?:^|[;\s])inset\s*:\s*0(?=[;\s!}]|$)/i;
  const posAbsoluteRe = /(?:^|[;\s])position\s*:\s*absolute(?=[;\s!}]|$)/i;
  const posFixedRe = /(?:^|[;\s])position\s*:\s*fixed(?=[;\s!}]|$)/i;

  const ensure = (cls) => {
    let info = classInfo.get(cls);
    if (!info) {
      info = {
        clipsX: false,
        clipsY: false,
        hasOverflowOrContain: false,
        hasContain: false,
        isViewportShell: false,
        padX: false,
        padY: false,
        marginX: false,
        marginY: false,
        hasSelectionOrPillShadow: false,
        hasElevatedCardShadow: false,
        isAbsolute: false,
        isFixed: false,
      };
      classInfo.set(cls, info);
    }
    return info;
  };

  for (const css of cssContents) {
    const clean = stripCssComments(css);
    const blocks = parseCssBlocks(clean).filter((b) => !b.selector.startsWith('@') && !b.body.includes('{'));
    for (const b of blocks) {
      const pad = getBoxSpacingByAxis(b.body, 'padding');
      const margin = getBoxSpacingByAxis(b.body, 'margin');
      const hasContain = hasContainClipping(b.body);
      const clipsAll = overflowAllRe.test(b.body) || hasContain;
      const clipsX = clipsAll || overflowXRe.test(b.body);
      const clipsY = clipsAll || overflowYRe.test(b.body);
      const hasShadow = selectionOrPillShadowRe.test(b.body);
      const hasCardShadow = elevatedCardShadowRe.test(b.body);
      const isAbs = posAbsoluteRe.test(b.body);
      const isFix = posFixedRe.test(b.body);
      const isViewportShell = viewportShellRe.test(b.body);

      for (const rawSel of b.selector.split(',')) {
        const sel = rawSel.trim();
        if (!sel || sel.includes('::')) continue;
        // Tomar el último segmento simple del selector para asociarlo a la clase objetivo
        const segments = sel.split(/[\s>+~]+/).filter(Boolean);
        const lastSeg = segments[segments.length - 1] || '';
        const classMatches = lastSeg.match(/\.([a-zA-Z0-9_-]+)/g);
        if (!classMatches) continue;
        const isRootSimpleSel = segments.length === 1;
        for (const cm of classMatches) {
          const cls = cm.slice(1);
          const info = ensure(cls);
          if (isRootSimpleSel && !lastSeg.includes(':hover') && !lastSeg.includes(':active')) {
            if (clipsX) info.clipsX = true;
            if (clipsY) info.clipsY = true;
            if (clipsX || clipsY) info.hasOverflowOrContain = true;
            if (hasContain) info.hasContain = true;
            if (isViewportShell) info.isViewportShell = true;
            if (pad.hasX) info.padX = true;
            if (pad.hasY) info.padY = true;
            if (margin.hasX) info.marginX = true;
            if (margin.hasY) info.marginY = true;
            if (isAbs) info.isAbsolute = true;
            if (isFix) info.isFixed = true;
          }
          if (hasShadow) {
            info.hasSelectionOrPillShadow = true;
          }
          if (hasCardShadow) {
            info.hasElevatedCardShadow = true;
          }
        }
      }
    }
  }

  return classInfo;
}

// Helper R21 (cruce TSX <-> CSS Modules) + R41.3 (popovers absolutos en overflow y portales UI)
function checkTsxCssContainment(filePath, normRel, content) {
  let r21Count = 0;
  let r41Count = 0;

  if (normRel.includes('.test.') || normRel.includes('.spec.')) {
    return { r21Count, r41Count };
  }

  // Salida rápida si el TSX no importa ningún CSS
  if (!content.includes('.css')) {
    return { r21Count, r41Count };
  }

  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const cssContents = resolveImportedCssFiles(filePath, sf);
  if (cssContents.length === 0) {
    return { r21Count, r41Count };
  }

  const classInfo = buildCssClassMetadata(cssContents);

  // R41.3 (parte TSX): componentes UI con .panel/.popover position: fixed deben usar createPortal
  if (normRel.startsWith('components/ui/')) {
    const panelInfo = classInfo.get('panel');
    const popoverInfo = classInfo.get('popover');
    if ((panelInfo && panelInfo.isFixed) || (popoverInfo && popoverInfo.isFixed)) {
      if (!content.includes('createPortal')) {
        r41Count++;
      }
    }
  }

  const popoverNameRe = /(?:popover|dropdown|menu|tooltip|pickerPanel)/i;
  const flaggedR21 = new Set();
  const flaggedR41 = new Set();

  // Recorrer árbol JSX manteniendo pila de ancestros (se reinicia dentro de createPortal)
  const visit = (node, ancestors) => {
    if (ts.isCallExpression(node)) {
      const exprText = node.expression.getText(sf);
      if (exprText === 'createPortal' || exprText.endsWith('.createPortal')) {
        // El primer argumento de createPortal se monta fuera del subárbol DOM actual
        if (node.arguments.length > 0) {
          visit(node.arguments[0], []);
        }
        for (let i = 1; i < node.arguments.length; i++) {
          visit(node.arguments[i], ancestors);
        }
        return;
      }
    }

    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const open = ts.isJsxElement(node) ? node.openingElement : node;
      const tag = open.tagName.getText(sf);
      let classAttr = null;
      let isModalCarousel = false;
      for (const attr of open.attributes.properties) {
        if (ts.isJsxAttribute(attr) && attr.name) {
          const attrName = attr.name.getText(sf);
          if (attrName === 'className') classAttr = attr;
          if (attrName === 'data-modal-carousel') isModalCarousel = true;
        }
      }
      const clsSet = extractStyleClassNames(classAttr, sf);

      // Evaluar R41.3: elemento absoluto tipo popover/dropdown/menu dentro de ancestro con overflow
      for (const cls of clsSet) {
        const info = classInfo.get(cls);
        if (info && info.isAbsolute && popoverNameRe.test(cls)) {
          for (const anc of ancestors) {
            for (const ancCls of anc.classes) {
              const ancInfo = classInfo.get(ancCls);
              if (ancInfo && ancInfo.hasOverflowOrContain) {
                const key = `${ancCls}=>${cls}`;
                if (!flaggedR41.has(key)) {
                  flaggedR41.add(key);
                  r41Count++;
                }
              }
            }
          }
        }
      }

      // Evaluar R21 (cruce clases planas, B-08): hijo con <SelectableSurface>, <SegmentedControl>,
      // --elevation-selection*, --elevation-pill, --elevation-sm/md/lg o --focus-ring
      // dentro de ancestro con overflow/contain y padding 0 sin ancestro intermedio con padding en ese eje
      const childHasStrictInteractiveShadow =
        tag === 'SegmentedControl' ||
        tag === 'SelectableSurface' ||
        Array.from(clsSet).some((cls) => classInfo.get(cls)?.hasSelectionOrPillShadow);
      const childHasElevatedCardShadow = Array.from(clsSet).some(
        (cls) => classInfo.get(cls)?.hasElevatedCardShadow,
      );
      const childHasSelectionOrPill = childHasStrictInteractiveShadow || childHasElevatedCardShadow;

      if (childHasSelectionOrPill) {
        const childIsFixed = Array.from(clsSet).some((cls) => classInfo.get(cls)?.isFixed);
        const childMarginX = Array.from(clsSet).some((cls) => classInfo.get(cls)?.marginX);
        const childMarginY = Array.from(clsSet).some((cls) => classInfo.get(cls)?.marginY);

        let shieldedX = childMarginX;
        let shieldedY = childMarginY;

        for (let idx = ancestors.length - 1; idx >= 0; idx--) {
          const anc = ancestors[idx];
          if (anc.isModalCarousel) {
            shieldedX = true;
            shieldedY = true;
            break;
          }
          let ancPadX = false;
          let ancPadY = false;
          let ancIsViewportShell = false;
          for (const ancCls of anc.classes) {
            const ancInfo = classInfo.get(ancCls);
            if (!ancInfo) continue;
            if (ancInfo.padX) ancPadX = true;
            if (ancInfo.padY) ancPadY = true;
            if (ancInfo.isViewportShell) ancIsViewportShell = true;
          }
          for (const ancCls of anc.classes) {
            const ancInfo = classInfo.get(ancCls);
            if (!ancInfo || !ancInfo.hasOverflowOrContain) continue;
            if (childIsFixed && !ancInfo.hasContain) continue;
            if (!childHasStrictInteractiveShadow && ancIsViewportShell) continue;
            const clipsXZero = ancInfo.clipsX && !ancPadX && !shieldedX;
            const clipsYZero = ancInfo.clipsY && !ancPadY && !shieldedY;
            if (clipsXZero || clipsYZero) {
              const childLabel =
                tag === 'SegmentedControl' || tag === 'SelectableSurface'
                  ? tag
                  : Array.from(clsSet).join('.');
              const key = `${ancCls}=>${childLabel}`;
              if (!flaggedR21.has(key)) {
                flaggedR21.add(key);
                r21Count++;
              }
            }
          }
          if (ancPadX) shieldedX = true;
          if (ancPadY) shieldedY = true;
        }
      }

      if (ts.isJsxElement(node)) {
        const nextAncestors = [...ancestors, { classes: clsSet, isModalCarousel }];
        for (const child of node.children) {
          visit(child, nextAncestors);
        }
      }
      return;
    }

    ts.forEachChild(node, (child) => visit(child, ancestors));
  };

  visit(sf, []);

  return { r21Count, r41Count };
}

// Helper R41.4: exige overflow visible y flex-shrink: 0 en íconos animados, SubcategoriaIcon y MovimientoAvatar
function checkR41IconsAndAvatars(filePath, normRel, content) {
  let count = 0;
  if (normRel.includes('.test.') || normRel.includes('.spec.')) return count;

  const isAnimatedIcon = normRel.startsWith('components/ui/icons/animated/');
  const isSubcategoriaIcon = normRel === 'components/ui/SubcategoriaIcon.tsx';
  const isMovimientoAvatar = normRel === 'components/ui/MovimientoAvatar.tsx';
  if (!isAnimatedIcon && !isSubcategoriaIcon && !isMovimientoAvatar) return count;

  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

  const getAttrText = (openElem, name) => {
    for (const attr of openElem.attributes.properties) {
      if (ts.isJsxAttribute(attr) && attr.name && attr.name.getText(sf) === name && attr.initializer) {
        return attr.initializer.getText(sf);
      }
    }
    return '';
  };

  if (isAnimatedIcon) {
    let svgCount = 0;
    const visitIcon = (node) => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const tag = node.tagName.getText(sf);
        if (tag === 'motion.svg' || tag === 'svg') {
          svgCount++;
          const overflowAttr = getAttrText(node, 'overflow');
          const styleAttr = getAttrText(node, 'style');
          const hasOverflowVisible =
            /['"]visible['"]/.test(overflowAttr) ||
            /buildIconSvgStyle\s*\(/.test(styleAttr) ||
            /overflow\s*:\s*['"]visible['"]/.test(styleAttr);
          const hasFlexShrinkZero =
            /buildIconSvgStyle\s*\(/.test(styleAttr) ||
            /flexShrink\s*:\s*0\b/.test(styleAttr);
          if (!hasOverflowVisible || !hasFlexShrinkZero) {
            count++;
          }
        }
      }
      ts.forEachChild(node, visitIcon);
    };
    visitIcon(sf);

    // Si es un wrapper sin <motion.svg> directo (ej. loader.tsx -> LunarLoader), verificar overflow visible y flexShrink: 0
    if (svgCount === 0) {
      const hasOverflow = /overflow\s*:\s*['"]visible['"]|buildIconSvgStyle\s*\(/.test(content);
      const hasFlexShrink = /flexShrink\s*:\s*0\b|buildIconSvgStyle\s*\(/.test(content);
      if (!hasOverflow || !hasFlexShrink) {
        count++;
      }
    }
  }

  if (isSubcategoriaIcon) {
    let imgFound = false;
    const visitSub = (node) => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        if (node.tagName.getText(sf) === 'img') {
          imgFound = true;
          const styleAttr = getAttrText(node, 'style');
          if (!/flexShrink\s*:\s*0\b/.test(styleAttr)) {
            count++;
          }
        }
      }
      ts.forEachChild(node, visitSub);
    };
    visitSub(sf);
    if (!imgFound) count++;
  }

  if (isMovimientoAvatar) {
    const requiredTags = new Set(['img', 'Target', 'ArrowLeftRight', 'SubcategoriaIcon', 'CreditCard']);
    const visitAvatar = (node) => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const tag = node.tagName.getText(sf);
        if (requiredTags.has(tag)) {
          const styleAttr = getAttrText(node, 'style');
          if (!/flexShrink\s*:\s*0\b/.test(styleAttr)) {
            count++;
          }
        }
      }
      ts.forEachChild(node, visitAvatar);
    };
    visitAvatar(sf);
  }

  return count;
}

// Helper para R31: verifica si existen reglas :hover con transform/scale/translate fuera de @media (hover: hover)
function checkHoverTransformOutsideMedia(css) {
  let violationsCount = 0;
  let i = 0;
  const n = css.length;
  while (i < n) {
    const braceOpen = css.indexOf('{', i);
    if (braceOpen === -1) break;
    const header = css.substring(i, braceOpen).trim();
    let depth = 1;
    let j = braceOpen + 1;
    while (j < n && depth > 0) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}') depth--;
      j++;
    }
    const body = css.substring(braceOpen + 1, j - 1);
    if (header.startsWith('@media')) {
      const isHoverMedia = /hover\s*:\s*hover/i.test(header);
      if (!isHoverMedia) {
        violationsCount += checkHoverTransformOutsideMedia(body);
      }
    } else {
      if (header.includes(':hover')) {
        const hasTransform = /(?:^|[;\s])(?:transform\s*:|scale\(|translate)/i.test(body);
        if (hasTransform) {
          violationsCount++;
        }
      }
    }
    i = j;
  }
  return violationsCount;
}

// Analizar archivo TSX
// Helper R01 (B-07): detecta atributos JSX o estilos zIndex con literales numéricos < 0 o >= 100
function checkR01Tsx(filePath, normRel, content) {
  if (normRel.includes('.test.') || normRel.includes('.spec.')) return 0;
  if (!content.includes('zIndex')) return 0;

  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let count = 0;

  const isInvalidZIndexLiteral = (node) => {
    if (!node) return false;
    if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) {
      return isInvalidZIndexLiteral(node.expression);
    }
    if (ts.isJsxExpression(node)) {
      return isInvalidZIndexLiteral(node.expression);
    }
    if (ts.isNumericLiteral(node)) {
      const n = Number(node.text);
      return Number.isFinite(n) && (n < 0 || n >= 100);
    }
    if (
      ts.isPrefixUnaryExpression(node) &&
      node.operator === ts.SyntaxKind.MinusToken &&
      ts.isNumericLiteral(node.operand)
    ) {
      const n = -Number(node.operand.text);
      return Number.isFinite(n) && (n < 0 || n >= 100);
    }
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      const trimmed = node.text.trim();
      if (/^var\(\s*--z-[a-z0-9-]+\s*\)$/i.test(trimmed)) return false;
      if (/^-?\d+$/.test(trimmed)) {
        const n = Number(trimmed);
        return n < 0 || n >= 100;
      }
      return false;
    }
    if (ts.isConditionalExpression(node)) {
      return isInvalidZIndexLiteral(node.whenTrue) || isInvalidZIndexLiteral(node.whenFalse);
    }
    return false;
  };

  const visit = (node) => {
    if (ts.isJsxAttribute(node) && node.name && node.name.getText(sf) === 'zIndex' && node.initializer) {
      if (isInvalidZIndexLiteral(node.initializer)) {
        count++;
      }
    } else if (ts.isPropertyAssignment(node)) {
      const propName = node.name.getText(sf).replace(/^['"]|['"]$/g, '');
      if (propName === 'zIndex' && isInvalidZIndexLiteral(node.initializer)) {
        count++;
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(sf);
  return count;
}

export function auditTsxFile(filePath, relPath, content) {
  const violations = {
    R01: 0, R02: 0, R03: 0, R04: 0, R05: 0,
    R06: 0, R07: 0, R08: 0, R09: 0, R10: 0,
    R11: 0, R12: 0, R13: 0, R14: 0,
    R15: 0, R16: 0, R17: 0, R18: 0, R19: 0,
    R20: 0, R21: 0, R22: 0, R23: 0, R24: 0, R25: 0,
    R26: 0, R27: 0, R28: 0, R29: 0, R30: 0, R31: 0,
    R32: 0, R33: 0, R34: 0, R35: 0, R36: 0, R37: 0, R38: 0, R39: 0, R40: 0, R41: 0, R42: 0, R43: 0, R44: 0, R45: 0, R46: 0, R47: 0,
    R48: 0, R49: 0, R50: 0, R51: 0,
    R52: 0, R53: 0, R54: 0, R55: 0, R56: 0, R57: 0,
  };

  const normRel = relPath.replace(/\\/g, '/');
  const fileName = path.basename(filePath);
  const isModalCandidate = /Modal|Dialog|Drawer|Sheet/.test(fileName);
  const isCanonicalModal = relPath.endsWith('ui/Modal/Modal.tsx') || relPath.endsWith('ui\\Modal\\Modal.tsx');
  const isDelegatedDesktopPopover =
    relPath.endsWith('components/transferencias/TransferenciasFilterBar.tsx') ||
    relPath.endsWith('components\\transferencias\\TransferenciasFilterBar.tsx');
  const usesModal = content.includes('<Modal') || content.includes('ui/Modal') || content.includes('@/components/ui/Modal');

  // R11: Modales y hojas propios que no usan Modal canónico (endurecido)
  if (!isCanonicalModal) {
    if (isModalCandidate && !usesModal) {
      violations.R11 = 1;
    } else if (content.includes('createPortal(') && !usesModal && !isDelegatedDesktopPopover) {
      const hasInteractiveContent = /<form|<input|<button|<select|<textarea|role="dialog"/i.test(content);
      if (hasInteractiveContent) {
        violations.R11 = 1;
      }
    }
  }

  // R22: TSX que usa el Modal base y contiene elementos de formulario sin ningún data-modal-block
  if (usesModal && !isCanonicalModal) {
    const hasFormElements = /<(?:input|select|textarea|MontoInput|DateInput|TimeInput|SelectInput|PhoneCountrySelect|ColorPicker|SegmentedControl)\b/.test(content);
    if (hasFormElements && !content.includes('data-modal-block')) {
      violations.R22 = 1;
    }
  }

  // R24: Renderers de movimientos con SubcategoriaIcon/CategoriaIcon directamente en .map fuera de MovimientoAvatar
  const isExemptR24 = relPath.includes('MovimientoAvatar') ||
                      relPath.includes('GrupoCuotasAvatar') ||
                      relPath.includes('SubcategoriaIcon') ||
                      relPath.includes('CategoriaIcon') ||
                      relPath.includes('Chart') ||
                      relPath.includes('Selector') ||
                      relPath.includes('importacion');
  if (!isExemptR24) {
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.includes('.map(') && /(?:transaccion|movimiento|cuota|grupo)/i.test(line)) {
        const nextLines = lines.slice(i, Math.min(i + 35, lines.length)).join('\n');
        if ((nextLines.includes('<SubcategoriaIcon') || nextLines.includes('<CategoriaIcon')) && !nextLines.includes('<MovimientoAvatar')) {
          violations.R24++;
        }
      }
    }
  }

  // R25: Renderers de movimientos con íconos directos (ArrowDownLeft, etc.) en .map fuera de MovimientoAvatar
  const isExemptR25 = relPath.includes('MovimientoAvatar') ||
                      relPath.includes('GrupoCuotasAvatar') ||
                      relPath.includes('TransaccionRow') ||
                      relPath.includes('MovimientoRow') ||
                      relPath.includes('Chart') ||
                      relPath.includes('Selector') ||
                      relPath.includes('importacion');
  if (!isExemptR25) {
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.includes('.map(') && /(?:transaccion|movimiento|cuota|grupo)/i.test(line)) {
        const nextLines = lines.slice(i, Math.min(i + 35, lines.length)).join('\n');
        const hasDirectIcon = /<(?:ArrowDownLeft|ArrowUpRight|ArrowDown|ArrowUp|CreditCard|TrendingUp|TrendingDown|Trophy|DollarSign)\b/.test(nextLines);
        if (hasDirectIcon && !nextLines.includes('<MovimientoAvatar') && !nextLines.includes('<GrupoCuotasAvatar')) {
          violations.R25++;
        }
      }
    }
  }

  // R26: data-modal-stack en un contenedor que tenga como hijo un header o footer del modal
  if (content.includes('data-modal-stack')) {
    const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    function checkR26(node) {
      if (ts.isJsxElement(node)) {
        let hasStack = false;
        for (const attr of node.openingElement.attributes.properties) {
          if (ts.isJsxAttribute(attr) && attr.name && attr.name.getText(sf) === 'data-modal-stack') {
            hasStack = true;
            break;
          }
        }
        if (hasStack) {
          for (const child of node.children) {
            if (ts.isJsxElement(child) || ts.isJsxSelfClosingElement(child)) {
              const open = ts.isJsxElement(child) ? child.openingElement : child;
              const tag = open.tagName.getText(sf);
              let cls = '';
              for (const ca of open.attributes.properties) {
                if (ts.isJsxAttribute(ca) && ca.name && ca.name.getText(sf) === 'className' && ca.initializer) {
                  cls = ca.initializer.getText(sf).toLowerCase();
                }
              }
              const isHeader = tag === 'ModalHeader' || /(?:modal|form|step|sheet|picker|dialog)header/i.test(cls) || (tag === 'h2');
              const isFooter = tag === 'ModalFooter' || /(?:modal|form|step|sheet|picker|dialog)footer/i.test(cls) || /(?:actionsrow|draweractions)/i.test(cls);
              if (isHeader || isFooter) {
                violations.R26++;
              }
            }
          }
        }
      }
      ts.forEachChild(node, checkR26);
    }
    checkR26(sf);
  }

  // R27: estilo inline con margin/padding vertical dentro de un modal
  const isExcludedR27 = /Page|Layout|Provider|Chart/.test(fileName);
  if (isModalCandidate && !isCanonicalModal && !isExcludedR27) {
    const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    function checkR27(node) {
      if (ts.isJsxAttribute(node) && node.name && node.name.getText(sf) === 'style' && node.initializer) {
        const text = node.initializer.getText(sf);
        if (/(?:margin(?:Top|Bottom)?|padding(?:Top|Bottom)?)\s*:/i.test(text)) {
          violations.R27++;
        }
      }
      ts.forEachChild(node, checkR27);
    }
    checkR27(sf);
  }

  // R32: Inputs reales en TSX con font-size móvil < 16px (B7)
  const isExcludedR32_R33 = relPath.startsWith('pages/admin/') || relPath.startsWith('pages\\admin\\') || relPath.startsWith('pages/AdminPage.') || relPath.startsWith('pages\\AdminPage.');
  if (!isExcludedR32_R33 && /<(?:input|select|textarea)\b/i.test(content)) {
    const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const cssImports = [];
    for (const st of sf.statements) {
      if (ts.isImportDeclaration(st) && st.moduleSpecifier) {
        const mod = st.moduleSpecifier.text;
        if (mod.endsWith('.css')) cssImports.push(path.resolve(path.dirname(filePath), mod));
      }
    }
    function checkInputs(n) {
      if (ts.isJsxElement(n) || ts.isJsxSelfClosingElement(n)) {
        const elem = ts.isJsxElement(n) ? n.openingElement : n;
        const tag = elem.tagName.getText(sf);
        if (['input', 'select', 'textarea'].includes(tag)) {
          let type = '';
          let cls = '';
          for (const a of elem.attributes.properties) {
            if (ts.isJsxAttribute(a) && a.name) {
              if (a.name.getText(sf) === 'type' && a.initializer) type = a.initializer.text || '';
              if (a.name.getText(sf) === 'className' && a.initializer) cls = a.initializer.getText(sf);
            }
          }
          if (type !== 'checkbox' && type !== 'radio' && type !== 'hidden') {
            const m = cls.match(/styles\.([a-zA-Z0-9_-]+)/);
            if (m) {
              const clsName = m[1];
              for (const cp of cssImports) {
                if (!fs.existsSync(cp)) continue;
                const cssContent = fs.readFileSync(cp, 'utf-8');
                if (cssContent.includes('.' + clsName)) {
                  const reg = new RegExp('\\.' + clsName + '\\b[^{]*\\{([^}]+)\\}', 'g');
                  let rm;
                  while ((rm = reg.exec(cssContent)) !== null) {
                    const b = rm[1];
                    const fm = b.match(/font-size\s*:\s*([0-9.]+)px/i);
                    if (fm && parseFloat(fm[1]) < 16) {
                      if (!cssContent.includes('--control-font-mobile') && !/max-width\s*:\s*(?:768|767\.98|767)px/.test(cssContent)) {
                        violations.R32++;
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
      ts.forEachChild(n, checkInputs);
    }
    checkInputs(sf);
  }

  // R33: Filas de botones del footer de modal con gap distinto de var(--modal-footer-btn-gap) (B8)
  if (!isExcludedR32_R33 && (content.includes('Modal') || content.includes('modal'))) {
    const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const cssImports = [];
    for (const st of sf.statements) {
      if (ts.isImportDeclaration(st) && st.moduleSpecifier) {
        const mod = st.moduleSpecifier.text;
        if (mod.endsWith('.css')) cssImports.push(path.resolve(path.dirname(filePath), mod));
      }
    }
    function checkFooterNode(node) {
      if (!node) return;
      if (ts.isJsxElement(node)) checkButtonContainer(node);
      ts.forEachChild(node, checkFooterNode);
    }
    function checkButtonContainer(elem) {
      let btnCount = 0;
      for (const ch of elem.children) {
        if (ts.isJsxElement(ch) || ts.isJsxSelfClosingElement(ch)) {
          const tag = (ts.isJsxElement(ch) ? ch.openingElement : ch).tagName.getText(sf);
          if (['Button', 'button'].includes(tag)) btnCount++;
        }
      }
      if (btnCount >= 2) {
        let cls = '';
        for (const a of elem.openingElement.attributes.properties) {
          if (ts.isJsxAttribute(a) && a.name && a.name.getText(sf) === 'className' && a.initializer) {
            cls = a.initializer.getText(sf);
          }
        }
        const m = cls.match(/styles\.([a-zA-Z0-9_-]+)/);
        if (m) {
          const clsName = m[1];
          for (const cp of cssImports) {
            if (!fs.existsSync(cp)) continue;
            const cssContent = fs.readFileSync(cp, 'utf-8');
            const reg = new RegExp('\\.' + clsName + '\\b[^{]*\\{([^}]+)\\}', 'g');
            let rm;
            while ((rm = reg.exec(cssContent)) !== null) {
              const b = rm[1];
              const gm = b.match(/(?:^|[;\s])(?:gap|column-gap)\s*:\s*([^;]+)/i);
              if (gm) {
                const v = gm[1].trim();
                if (!v.includes('var(--modal-footer-btn-gap)') && v !== '12px') {
                  violations.R33++;
                }
              }
            }
          }
        }
      }
    }
    function checkFooters(n, inFooter = false) {
      let curFooter = inFooter;
      if (ts.isJsxElement(n)) {
        const tag = n.openingElement.tagName.getText(sf);
        if (tag === 'ModalFooter') curFooter = true;
        if (tag === 'Modal') {
          for (const a of n.openingElement.attributes.properties) {
            if (ts.isJsxAttribute(a) && a.name && a.name.getText(sf) === 'footer') {
              checkFooterNode(a.initializer);
            }
          }
        }
      }
      if (curFooter && ts.isJsxElement(n)) {
        checkButtonContainer(n);
      }
      ts.forEachChild(n, ch => checkFooters(ch, curFooter));
    }
    checkFooters(sf, false);
  }

  // R34: Elemento <select> nativo en todo src/**/*.tsx (excluye tests y pages/admin/diseno/**)
  const isExemptR34 =
    normRel.includes('.test.') ||
    normRel.includes('.spec.') ||
    normRel.startsWith('pages/admin/diseno/');
  if (!isExemptR34 && /<select\b/.test(content)) {
    const sfR34 = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const checkR34 = (node) => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        if (node.tagName.getText(sfR34) === 'select') {
          violations.R34++;
        }
      }
      ts.forEachChild(node, checkR34);
    };
    checkR34(sfR34);
  }

  // R36: Texto visible con 'ARS' o 'USD' en lugar de 'Pesos' o 'Dólares'
  const isTargetR36 = relPath.startsWith('pages/app/') || relPath.startsWith('pages\\app\\') ||
                      relPath.startsWith('components/') || relPath.startsWith('components\\');
  if (isTargetR36 && !relPath.includes('.test.') && !relPath.includes('/admin/') && !relPath.includes('\\admin\\')) {
    const lines = content.split('\n');
    for (let idx = 0; idx < lines.length; idx++) {
      const rawLine = lines[idx];
      const trimmed = rawLine.trim();
      if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) continue;

      // 1. Texto directo en JSX que contenga la palabra ARS o USD
      if (/>[^<{}]*\b(?:ARS|USD)\b[^<{}]*</.test(trimmed)) {
        violations.R36++;
      }

      // 2. Propiedades de texto visibles (label, title, placeholder, description, subtitle) con ARS o USD
      if (/\b(?:label|title|description|placeholder|subtitle)\s*[:=]\s*['"`][^'"`]*\b(?:ARS|USD)\b[^'"`]*['"`]/.test(trimmed)) {
        if (!trimmed.includes("'Pesos'") && !trimmed.includes('"Pesos"')) {
          violations.R36++;
        }
      }

      // 3. Template literals con (ARS) o (USD) literales
      if (/`[^`]*\((?:ARS|USD)\)[^`]*`/.test(trimmed)) {
        violations.R36++;
      }

      // 4. Interpolación directa del código de moneda cruda como label visible
      if (/\b(?:label|title|description|placeholder|subtitle|name)\s*[:=]\s*`[^`]*\(\s*\$\{[^}]*\bmoneda\b[^}]*\}\s*\)[^`]*`/.test(trimmed)) {
        if (!trimmed.includes('formatMoneda') && !trimmed.includes('formatMonto') && !trimmed.includes("'Pesos'")) {
          violations.R36++;
        }
      }
    }
  }

  // R38: Prohibido armar botones de colapso ad-hoc en TSX (debe usarse CollapseToggle)
  const isTargetR38Tsx = (relPath.startsWith('pages/app/') || relPath.startsWith('pages\\app\\')) &&
                         !relPath.includes('.test.') && !relPath.includes('CollapseToggle');
  if (isTargetR38Tsx) {
    const lines = content.split('\n');
    for (const l of lines) {
      const trimmed = l.trim();
      if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) continue;
      if (/\b(?:toggleCollapseBtn|cicloHeaderActions)\b/i.test(l)) {
        violations.R38++;
      }
    }
  }

  // R40: Prohibir <button> nativos sin atributo type explícito ("button", "submit" o "reset")
  if (!relPath.includes('.test.') && /<button\b/.test(content)) {
    const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const checkR40 = (node) => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        if (node.tagName.getText(sf) === 'button') {
          let hasValidType = false;
          for (const attr of node.attributes.properties) {
            if (ts.isJsxAttribute(attr) && attr.name && attr.name.getText(sf) === 'type' && attr.initializer) {
              if (ts.isStringLiteral(attr.initializer)) {
                if (['button', 'submit', 'reset'].includes(attr.initializer.text)) {
                  hasValidType = true;
                }
              } else if (ts.isJsxExpression(attr.initializer) && attr.initializer.expression) {
                hasValidType = true;
              }
            }
          }
          if (!hasValidType) {
            violations.R40++;
          }
        }
      }
      ts.forEachChild(node, checkR40);
    };
    checkR40(sf);
  }

  // R01 (parte TSX, B-07): atributos JSX o propiedades style zIndex con literales numéricos < 0 o >= 100
  violations.R01 += checkR01Tsx(filePath, normRel, content);

  // R21 (cruce clases planas TSX <-> CSS Modules) y R41.3 (popovers en overflow / portales UI)
  const containment = checkTsxCssContainment(filePath, normRel, content);
  violations.R21 += containment.r21Count;
  violations.R41 += containment.r41Count;

  // R41.4: íconos animados, SubcategoriaIcon y MovimientoAvatar con overflow visible y flexShrink: 0
  violations.R41 += checkR41IconsAndAvatars(filePath, normRel, content);

  // R42 (parte TSX): prohibición de clases Tailwind de color hardcodeadas
  violations.R42 += checkR42Tsx(normRel, content);

  // R43.3 (parte TSX): proximidad Gestalt en modales (refuerzo de R22)
  violations.R43 += checkR43Tsx(filePath, normRel, content, usesModal, isCanonicalModal);

  // R44 (parte TSX): R44.1 labels/accesibilidad, R44.2 ARIA error/auth/nested, R44.3 teclados/noValidate, R44.4 doble submit
  violations.R44 += checkR44Tsx(filePath, normRel, content);

  // R48: <div/span/li onClick> interactivo sin role válido, tabIndex y onKeyDown
  violations.R48 += checkR48Tsx(filePath, normRel, content);

  // R49: Pie de modal F1 (máximo 2 botones y prohibido tercer botón hermano de <ModalFooter>)
  violations.R49 += checkR49Tsx(filePath, normRel, content);

  // R51 (parte TSX): Prohibido shape="rounded" en TSX de producción
  violations.R51 += checkR51Tsx(filePath, normRel, content);

  // R52–R57 (Bloque 4, Tanda 5): Blindaje automático final de contención, recortes y portales
  violations.R52 += checkR52LucideReact(filePath, normRel, content);
  violations.R53 += checkR53BodyScrollOverflow(filePath, normRel, content);
  violations.R54 += checkR54InlineZIndexTsx(filePath, normRel, content);
  violations.R56 += checkR56InlineOverflowTsx(filePath, normRel, content);
  violations.R57 += checkR57InlineSvgOverflowTsx(filePath, normRel, content);

  return violations;
}

// Excepciones permanentes documentadas para R42 (sincronización dark y catálogo de tokens/escenas)
const R42_DARK_SYNC_EXEMPT = [
  'components/dashboard/BalanceCard/BalanceCard.module.css',
  'components/mock/WppChatMockup/WppChatMockup.module.css',
];

const R42_COLOR_LITERAL_EXEMPT = [
  'index.css',
  'styles/tokens.css',
  'styles/elevation.css',
  'components/dashboard/BalanceCard/BalanceCard.module.css',
  'components/mock/WppChatMockup/WppChatMockup.module.css',
  'components/ui/AtmosphericBackground/AtmosphericBackground.module.css',
  'components/ui/AtmosphericBackground/LunarLoading.module.css',
  'components/ui/SegmentedControl.module.css',
];

const R42_COLOR_PROPS = new Set([
  'color',
  'background',
  'background-color',
  'background-image',
  'border',
  'border-color',
  'border-top',
  'border-right',
  'border-bottom',
  'border-left',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'border-inline',
  'border-inline-color',
  'border-block',
  'border-block-color',
  'outline',
  'outline-color',
  'fill',
  'stroke',
  'caret-color',
  'accent-color',
  'text-decoration-color',
  'column-rule-color',
  'stop-color',
  'flood-color',
  'lighting-color',
  'box-shadow',
  'text-shadow',
]);

function checkR42Css(normRel, content) {
  let count = 0;
  const blocks = parseRawCssBlocks(content);
  const exemptDarkSync = R42_DARK_SYNC_EXEMPT.some((ex) => normRel === ex || normRel.endsWith(`/${ex}`));
  const exemptColorLiterals = R42_COLOR_LITERAL_EXEMPT.some((ex) => normRel === ex || normRel.endsWith(`/${ex}`));

  for (const b of blocks) {
    // R42.1: todo bloque con [data-theme="dark"] debe emparejarse con .dark y viceversa
    if (!exemptDarkSync) {
      const hasDataThemeDark = /\[data-theme=["']dark["']\]/.test(b.selector);
      const hasClassDark =
        /(?:^|[\s,(>+~])(?:html|:root)?\.dark(?![a-zA-Z0-9_-])/.test(b.selector) ||
        /:global\((?:html|:root)?\.dark(?![a-zA-Z0-9_-])\)/.test(b.selector);
      if (hasDataThemeDark !== hasClassDark) {
        count++;
      }
    }

    // R42.2, R42.2b y R42.2c: prohibir colores literales UI, funciones modernas y palabras clave en CSS
    if (!exemptColorLiterals) {
      if (/\[data-color-hex=/.test(b.selector)) continue;
      const decls = b.cleanBody.split(';');
      for (const rawDecl of decls) {
        const decl = rawDecl.trim();
        if (!decl) continue;
        const colonIdx = decl.indexOf(':');
        if (colonIdx === -1) continue;
        const prop = decl.substring(0, colonIdx).trim().toLowerCase();
        const val = decl.substring(colonIdx + 1).trim();
        if (!val) continue;
        if (!R42_COLOR_PROPS.has(prop) && !prop.startsWith('--')) continue;

        // R42.2: hex, rgb/rgba numérico y hsl/hsla numérico (incluyendo dentro de color-mix)
        const hasHex = /#[0-9a-fA-F]{3,8}\b/.test(val);
        const hasNumericRgb = /\brgba?\s*\(\s*\d/.test(val);
        const hasNumericHsl = /\bhsla?\s*\(\s*\d/.test(val);
        // R42.2b: funciones de color modernas (oklch, oklab, lch, lab, hwb)
        const hasModernColorFn = /\b(?:oklch|oklab|lch|lab|hwb)\s*\(/i.test(val);
        // R42.2c: palabras clave de color CSS (conservando transparent, currentColor, inherit, initial, unset)
        const hasNamedColor =
          /(?<![-\w])(?:white|black|red|green|blue|yellow|orange|gray|grey|purple|pink|cyan|magenta|lime|teal|navy|maroon|olive|silver|aqua|fuchsia|brown|gold|violet|indigo|coral|crimson|salmon|tomato|khaki|beige|ivory|snow)(?![-\w])/i.test(
            val,
          );
        if (hasHex || hasNumericRgb || hasNumericHsl || hasModernColorFn || hasNamedColor) {
          count++;
        }
      }
    }
  }

  return count;
}

const R42_TAILWIND_COLOR_RE =
  /(?:^|[\s"'`])(?:(?:hover|focus|focus-visible|active|disabled|dark|sm|md|lg|xl|2xl|group-hover(?:\/[a-zA-Z0-9_-]+)?):)*(?:(?:bg|text|border|ring|from|to|via|placeholder|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|100|200|300|400|500|600|700|800|900|950)(?:\/\d{1,3})?|(?:bg|text|border|ring)-(?:white|black)(?:\/\d{1,3})?)(?=[\s"'`}]|$)/g;

// Excepciones permanentes para R42.3 (literales de color en JSX/SVG de ilustraciones/banderas/chip EMV)
const R42_3_TSX_LITERAL_EXEMPT = [
  'components/dashboard/BalanceCard/BalanceCard.tsx',
  'components/mock/WppChatMockup/WppChatMockup.tsx',
  'components/ui/LunarLoader/LunarLoader.tsx',
  'components/ui/MontoInput/MontoInput.tsx',
  'components/tarjetas/RealCardPreview.tsx',
];

const R42_3_JSX_COLOR_ATTRS = new Set(['floodColor', 'fill', 'stroke', 'stopColor']);

const R42_3_STYLE_COLOR_PROPS = new Set([
  'color',
  'background',
  'backgroundColor',
  'borderColor',
  'borderTopColor',
  'borderRightColor',
  'borderBottomColor',
  'borderLeftColor',
  'outlineColor',
  'fill',
  'stroke',
  'stopColor',
  'floodColor',
]);

const R42_3_LITERAL_COLOR_RE =
  /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\s*\(\s*\d|\b(?:oklch|oklab|lch|lab|hwb)\s*\(/i;

function checkR42Tsx(normRel, content) {
  if (normRel.includes('.test.')) return 0;
  if (
    normRel.endsWith('components/dashboard/BalanceCard/BalanceCard.tsx') ||
    normRel.endsWith('components/mock/WppChatMockup/WppChatMockup.tsx')
  ) {
    return 0;
  }

  let count = 0;
  const lines = content.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) continue;
    const matches = line.match(R42_TAILWIND_COLOR_RE);
    if (matches) {
      count += matches.length;
    }
  }

  // R42.3: prohibir colores literales (#hex, rgb/rgba/hsl/oklch) en style={{...}} y atributos SVG JSX
  const exemptR42_3 = R42_3_TSX_LITERAL_EXEMPT.some((ex) => normRel === ex || normRel.endsWith(`/${ex}`));
  if (!exemptR42_3 && R42_3_LITERAL_COLOR_RE.test(content)) {
    const sf = ts.createSourceFile(normRel, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

    const hasColorLiteralNode = (node) => {
      let found = false;
      const walk = (n) => {
        if (found) return;
        if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
          if (R42_3_LITERAL_COLOR_RE.test(n.text)) {
            found = true;
            return;
          }
        } else if (ts.isTemplateExpression(n)) {
          if (R42_3_LITERAL_COLOR_RE.test(n.head.text)) {
            found = true;
            return;
          }
          for (const span of n.templateSpans) {
            if (R42_3_LITERAL_COLOR_RE.test(span.literal.text)) {
              found = true;
              return;
            }
          }
        }
        ts.forEachChild(n, walk);
      };
      walk(node);
      return found;
    };

    const visit = (node) => {
      if (ts.isJsxAttribute(node) && node.initializer) {
        const attrName = node.name.getText(sf);
        if (R42_3_JSX_COLOR_ATTRS.has(attrName)) {
          if (hasColorLiteralNode(node.initializer)) {
            count++;
          }
        } else if (attrName === 'style' && ts.isJsxExpression(node.initializer) && node.initializer.expression) {
          const expr = node.initializer.expression;
          if (ts.isObjectLiteralExpression(expr)) {
            for (const prop of expr.properties) {
              if (ts.isPropertyAssignment(prop)) {
                const propName = prop.name.getText(sf).replace(/^['"]|['"]$/g, '');
                if (R42_3_STYLE_COLOR_PROPS.has(propName) && hasColorLiteralNode(prop.initializer)) {
                  count++;
                }
              }
            }
          }
        }
      }
      ts.forEachChild(node, visit);
    };

    visit(sf);
  }

  return count;
}

// ── R43: Escala rítmica en padding/margin (R43.1), interlineado jerárquico (R43.2),
//         proximidad Gestalt en modales (R43.3) y Thumb Room >= 8px (R43.4) ──

const R43_SPACE_EXEMPT = [
  'styles/tokens.css',
  'styles/elevation.css',
  'styles/sileo.css',
  'components/ui/SegmentedControl.module.css',
  'components/dashboard/BalanceCard/BalanceCard.module.css',
  'components/mock/WppChatMockup/WppChatMockup.module.css',
];

const R43_THUMB_EXEMPT = [
  'components/ui/SegmentedControl.module.css',
  'components/dashboard/BalanceCard/BalanceCard.module.css',
  'components/mock/WppChatMockup/WppChatMockup.module.css',
];

const R43_SPACE_PROP_RE =
  /^(?:padding|margin)(?:-(?:top|right|bottom|left|inline|inline-start|inline-end|block|block-start|block-end))?$/;

const R43_ICON_OR_GLYPH_SELECTOR_RE =
  /(?:icon|arrow|chevron|close|dot|spinner|loader|avatar|emoji|symbol|glyph|check|star|sign|prefix|suffix|bullet|marker|monogram|initial|flag|currencySign|clearBtn|dismiss)/i;

const R43_DESC_SELECTOR_RE =
  /(?:Desc|Subtitle|Notice|Hint|Disclaimer|Explanation)(?![a-z])/i;

const R43_TITLE_SELECTOR_RE = /(?:Title|Heading|Label)(?![a-z])/i;

const R43_THUMB_CONTAINER_RE =
  /(?:Actions|Chips|Presets|FilterGroup|Stepper|ItemsList|AccountsList|PlanGrid|MobileMenu|CatList|MovsList|SheetActionsList|HeaderActions|TopNavTrack)/i;

const LEADING_TOKEN_VALUES = {
  '--leading-none': 1,
  '--leading-tight': 1.15,
  '--leading-snug': 1.25,
  '--leading-normal': 1.45,
  '--leading-relaxed': 1.6,
};

// Quita llamadas var(...) (con paréntesis anidados) para ignorar fallbacks dentro de var()
function stripVarFunctions(val) {
  let out = '';
  let i = 0;
  const n = val.length;
  while (i < n) {
    if (
      val.slice(i, i + 4).toLowerCase() === 'var(' &&
      (i === 0 || !/[a-zA-Z0-9_-]/.test(val[i - 1]))
    ) {
      let depth = 1;
      i += 4;
      while (i < n && depth > 0) {
        if (val[i] === '(') depth++;
        else if (val[i] === ')') depth--;
        i++;
      }
      out += ' ';
    } else {
      out += val[i];
      i++;
    }
  }
  return out;
}

// Verifica comentario de excepción válido /* <tag>: <motivo de al menos 15 caracteres> */
function hasValidDirectiveComment(rawText, tag) {
  const re = new RegExp(`/\\*\\s*${tag}\\s*:\\s*([\\s\\S]*?)\\*/`, 'g');
  let m;
  while ((m = re.exec(rawText)) !== null) {
    if (m[1].trim().length >= 15) return true;
  }
  return false;
}

// Determina si un valor de font-size alcanza >= 18px (1.125rem o tokens equivalentes)
function isFontSizeAtLeast18px(val) {
  const clean = val.replace(/!important/gi, '').trim();
  if (/var\(\s*--(?:text-lg|text-xl|modal-title-size|page-title-size)\b/i.test(clean)) {
    return true;
  }
  const noVar = stripVarFunctions(clean);
  const pxRe = /(\d+(?:\.\d+)?)px\b/gi;
  let m;
  while ((m = pxRe.exec(noVar)) !== null) {
    if (parseFloat(m[1]) >= 18) return true;
  }
  const remRe = /(\d+(?:\.\d+)?)rem\b/gi;
  while ((m = remRe.exec(noVar)) !== null) {
    if (parseFloat(m[1]) >= 1.125) return true;
  }
  return false;
}

// Resuelve el valor numérico sin unidad de line-height (retorna null si no aplica)
function parseUnitlessLineHeight(val) {
  const clean = val.replace(/!important/gi, '').trim();
  const varMatch = clean.match(/^var\(\s*(--leading-[a-z]+)(?:\s*,[^)]+)?\)$/i);
  if (varMatch) {
    const tok = varMatch[1].toLowerCase();
    if (Object.prototype.hasOwnProperty.call(LEADING_TOKEN_VALUES, tok)) {
      return LEADING_TOKEN_VALUES[tok];
    }
  }
  if (/^\d+(?:\.\d+)?$/.test(clean)) {
    return parseFloat(clean);
  }
  return null;
}

// Evalúa si un valor de gap/row-gap/column-gap es menor a 8px (para R43.4 Thumb Room)
function isGapBelow8px(val) {
  const clean = val.replace(/!important/gi, '').trim();
  if (/var\(\s*--(?:space-2xs|space-xs|space-icon)\b/i.test(clean)) {
    return true;
  }
  const noVar = stripVarFunctions(clean);
  const toks = splitCssTokens(noVar);
  for (const tok of toks) {
    const t = tok.trim();
    if (!t) continue;
    if (/^0(?:\.0+)?(?:px|rem|em)?$/i.test(t)) return true;
    const pxM = t.match(/^(\d+(?:\.\d+)?)px$/i);
    if (pxM && parseFloat(pxM[1]) < 8) return true;
    const remM = t.match(/^(\d+(?:\.\d+)?)rem$/i);
    if (remM && parseFloat(remM[1]) * 16 < 8) return true;
  }
  return false;
}

function checkR43Css(normRel, content) {
  let count = 0;
  const blocks = parseRawCssBlocks(content);
  const isSpaceExempt = R43_SPACE_EXEMPT.some((ex) => normRel === ex || normRel.endsWith(`/${ex}`));
  const isThumbExempt = R43_THUMB_EXEMPT.some((ex) => normRel === ex || normRel.endsWith(`/${ex}`));

  // Recolectar selectores que ya declaran line-height en cualquier regla del archivo (para overrides responsive de font-size)
  const selectorsWithLineHeight = new Set();
  for (const b of blocks) {
    if (/(?:^|[;\s])line-height\s*:/i.test(b.cleanBody)) {
      for (const rawSel of b.selector.split(',')) {
        const s = rawSel.trim();
        if (s) selectorsWithLineHeight.add(s);
      }
    }
  }

  for (const b of blocks) {
    const sel = b.selector;
    const selParts = sel.split(',').map((s) => s.trim()).filter(Boolean);
    const hasSpaceOk = hasValidDirectiveComment(b.rawBody, 'space-ok');
    const hasThumbOk = hasValidDirectiveComment(b.rawBody, 'thumb-ok');

    let blockHasLargeFont = false;
    let blockHasLineHeight = false;

    const decls = b.cleanBody.split(';');
    for (const rawDecl of decls) {
      const decl = rawDecl.trim();
      if (!decl) continue;
      const colonIdx = decl.indexOf(':');
      if (colonIdx === -1) continue;
      const prop = decl.substring(0, colonIdx).trim().toLowerCase();
      const val = decl.substring(colonIdx + 1).trim();
      if (!val) continue;

      // R43.1: Escala rítmica estricta en padding* y margin*
      if (!isSpaceExempt && !hasSpaceOk && R43_SPACE_PROP_RE.test(prop)) {
        const valNoVar = stripVarFunctions(val.replace(/!important/gi, ''));
        const pxRe = /(-?\d+(?:\.\d+)?)px\b/gi;
        let m;
        let hasInvalidPx = false;
        while ((m = pxRe.exec(valNoVar)) !== null) {
          const num = Math.abs(parseFloat(m[1]));
          if (!GAPS_PERMITIDOS.has(num)) {
            hasInvalidPx = true;
            break;
          }
        }
        if (hasInvalidPx) {
          count++;
        }
      }

      // R43.2a: Prohibir line-height con unidades fijas en px en todo src/**/*.css
      if (prop === 'line-height') {
        blockHasLineHeight = true;
        const valNoVar = stripVarFunctions(val.replace(/!important/gi, ''));
        if (/\d+(?:\.\d+)?px\b/i.test(valNoVar)) {
          count++;
        }

        // R43.2c: Bloquear line-height < 1.35 en selectores descriptivos/párrafo/aviso salvo título/label
        const lhNum = parseUnitlessLineHeight(val);
        if (lhNum !== null && lhNum < 1.35) {
          const isDescriptiveTarget = selParts.some(
            (part) => R43_DESC_SELECTOR_RE.test(part) && !R43_TITLE_SELECTOR_RE.test(part),
          );
          if (isDescriptiveTarget) {
            count++;
          }
        }
      }

      // Acumular font-size >= 18px para R43.2b
      if (prop === 'font-size' && isFontSizeAtLeast18px(val)) {
        blockHasLargeFont = true;
      }

      // R43.4: Thumb Room >= 8px en contenedores de controles interactivos consecutivos
      if (
        !isThumbExempt &&
        !hasThumbOk &&
        (prop === 'gap' || prop === 'row-gap' || prop === 'column-gap')
      ) {
        const isThumbContainer = selParts.some((part) => R43_THUMB_CONTAINER_RE.test(part));
        if (isThumbContainer && isGapBelow8px(val)) {
          count++;
        }
      }
    }

    // R43.2b: Exigir line-height explícito en todo selector con font-size >= 18px (salvo íconos/flechas/cierres/puntos/spinners)
    if (blockHasLargeFont && !blockHasLineHeight && !isSpaceExempt) {
      const needsExplicitLineHeight = selParts.some((part) => {
        if (part.includes('::') || part === 'html' || part === ':root') return false;
        if (R43_ICON_OR_GLYPH_SELECTOR_RE.test(part)) return false;
        if (selectorsWithLineHeight.has(part)) return false;
        return true;
      });
      if (needsExplicitLineHeight) {
        count++;
      }
    }
  }

  return count;
}

// Evalúa contenido interactivo simultáneo dentro de un data-modal-block respetando ramas excluyentes (ternarios)
function evaluateModalBlockContent(node, sf) {
  if (!node) {
    return { maxCarousels: 0, hasSegmented: false, hasBothSimultaneous: false };
  }

  if (ts.isConditionalExpression(node)) {
    const t = evaluateModalBlockContent(node.whenTrue, sf);
    const f = evaluateModalBlockContent(node.whenFalse, sf);
    return {
      maxCarousels: Math.max(t.maxCarousels, f.maxCarousels),
      hasSegmented: t.hasSegmented || f.hasSegmented,
      hasBothSimultaneous: t.hasBothSimultaneous || f.hasBothSimultaneous,
    };
  }

  if (ts.isJsxSelfClosingElement(node)) {
    const tag = node.tagName.getText(sf);
    const isSegmented = tag === 'SegmentedControl';
    let isCarousel = false;
    for (const attr of node.attributes.properties) {
      if (ts.isJsxAttribute(attr) && attr.name && attr.name.getText(sf) === 'data-modal-carousel') {
        isCarousel = true;
      }
    }
    return {
      maxCarousels: isCarousel ? 1 : 0,
      hasSegmented: isSegmented,
      hasBothSimultaneous: false,
    };
  }

  if (ts.isJsxElement(node)) {
    const open = node.openingElement;
    const tag = open.tagName.getText(sf);
    let isCarousel = false;
    let isNestedBlock = false;
    for (const attr of open.attributes.properties) {
      if (ts.isJsxAttribute(attr) && attr.name) {
        const name = attr.name.getText(sf);
        if (name === 'data-modal-carousel') isCarousel = true;
        if (name === 'data-modal-block') isNestedBlock = true;
      }
    }
    if (isNestedBlock) {
      return { maxCarousels: 0, hasSegmented: false, hasBothSimultaneous: false };
    }

    let totalCarousels = isCarousel ? 1 : 0;
    let hasSegmented = tag === 'SegmentedControl';
    let hasBoth = false;

    for (const child of node.children) {
      const sub = evaluateModalBlockContent(child, sf);
      totalCarousels += sub.maxCarousels;
      if (sub.hasSegmented) hasSegmented = true;
      if (sub.hasBothSimultaneous) hasBoth = true;
    }

    if (totalCarousels >= 1 && hasSegmented) {
      hasBoth = true;
    }

    return {
      maxCarousels: totalCarousels,
      hasSegmented,
      hasBothSimultaneous: hasBoth,
    };
  }

  let totalCarousels = 0;
  let hasSegmented = false;
  let hasBoth = false;
  ts.forEachChild(node, (child) => {
    const sub = evaluateModalBlockContent(child, sf);
    totalCarousels += sub.maxCarousels;
    if (sub.hasSegmented) hasSegmented = true;
    if (sub.hasBothSimultaneous) hasBoth = true;
  });
  if (totalCarousels >= 1 && hasSegmented) {
    hasBoth = true;
  }
  return {
    maxCarousels: totalCarousels,
    hasSegmented,
    hasBothSimultaneous: hasBoth,
  };
}

// Helper R43.3: Proximidad Gestalt en modales (sin .formField + data-modal-block en el mismo nodo,
// ni dos secciones interactivas independientes en el mismo data-modal-block)
function checkR43Tsx(filePath, normRel, content, usesModal, isCanonicalModal) {
  if (!usesModal || isCanonicalModal || normRel.includes('.test.')) return 0;
  if (!content.includes('data-modal-block')) return 0;

  let count = 0;
  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

  const visit = (node) => {
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const open = ts.isJsxElement(node) ? node.openingElement : node;
      let hasModalBlock = false;
      let classText = '';
      for (const attr of open.attributes.properties) {
        if (ts.isJsxAttribute(attr) && attr.name) {
          const name = attr.name.getText(sf);
          if (name === 'data-modal-block') hasModalBlock = true;
          if (name === 'className' && attr.initializer) {
            classText = attr.initializer.getText(sf);
          }
        }
      }

      if (hasModalBlock) {
        // 1. Prohibir mezclar .formField y data-modal-block en el mismo elemento JSX
        if (/\bformField\b/.test(classText)) {
          count++;
        }

        // 2. Prohibir envolver simultáneamente dos secciones interactivas independientes
        if (ts.isJsxElement(node)) {
          let totalCarousels = 0;
          let hasSegmented = false;
          let hasBoth = false;
          for (const child of node.children) {
            const sub = evaluateModalBlockContent(child, sf);
            totalCarousels += sub.maxCarousels;
            if (sub.hasSegmented) hasSegmented = true;
            if (sub.hasBothSimultaneous) hasBoth = true;
          }
          if (totalCarousels >= 2 || hasBoth || (totalCarousels >= 1 && hasSegmented)) {
            count++;
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(sf);
  return count;
}

// ── R44: Integridad de formularios e inputs (R44.1 labels/accesibilidad, R44.2 ARIA error/auth/controles,
//         R44.3 teclados móviles y noValidate, R44.4 bordes WCAG --border-control, variables fantasma y doble submit) ──

const R44_BORDER_EXEMPT = [
  'styles/tokens.css',
  'index.css',
  'styles/elevation.css',
  'components/dashboard/BalanceCard/BalanceCard.module.css',
  'components/mock/WppChatMockup/WppChatMockup.module.css',
  'components/ui/SegmentedControl.module.css',
];

// Selectores de estado no-reposo o pseudo-elementos que se omiten en la verificación de borde en reposo R44.4
const R44_NON_RESTING_STATE_RE =
  /:(?:hover|focus|focus-visible|focus-within|active|disabled|read-only|checked|indeterminate|placeholder-shown)\b|::|\[(?:disabled|aria-disabled|aria-invalid|data-invalid|data-error|data-state=["'](?:checked|open|active))|\.(?:disabled|error|inputError|textareaError|invalid|active|selected|open|focused)\b/i;

// Clases/etiquetas de control de formulario/campo/trigger sujetas a borde >= 3:1 (var(--border-control))
const R44_CONTROL_CLASS_RE =
  /\.(?:fieldInput|searchInput|input|trigger|montoOutlined|passwordInput|codeInput|dateInput|compositeInputWrap)(?![a-zA-Z0-9_-])/;

const R44_CONTROL_ELEMENT_RE = /^(?:input|textarea)(?![a-zA-Z0-9_-])/;

// Extrae el último segmento simple de un selector CSS respetando paréntesis (ej. :global(.dark) .fieldInput -> .fieldInput)
function getRightmostSelectorSegment(selPart) {
  let depth = 0;
  let lastSplit = -1;
  for (let i = 0; i < selPart.length; i++) {
    const ch = selPart[i];
    if (ch === '(' || ch === '[') depth++;
    else if ((ch === ')' || ch === ']') && depth > 0) depth--;
    else if (depth === 0 && /[\s>+~]/.test(ch)) {
      lastSplit = i;
    }
  }
  return selPart.slice(lastSplit + 1).trim();
}

// Verifica si una parte de selector CSS apunta a un input/campo/trigger en estado de reposo
function isR44RestingInputSelector(selPart) {
  if (R44_NON_RESTING_STATE_RE.test(selPart)) return false;
  const seg = getRightmostSelectorSegment(selPart);
  if (!seg) return false;
  // Ignorar inputs nativos ocultos o de tipo checkbox/radio/range/file con apariencia custom
  if (/^input\[type=["'](?:checkbox|radio|hidden|file|range)["']\]/i.test(seg)) return false;
  return R44_CONTROL_CLASS_RE.test(seg) || R44_CONTROL_ELEMENT_RE.test(seg);
}

// Helper R44 (parte CSS): R44.4 bordes WCAG --border-control y prohibición de variables fantasma (--border-strong)
function checkR44Css(normRel, content) {
  let count = 0;
  const blocks = parseRawCssBlocks(content);
  const isBorderExempt = R44_BORDER_EXEMPT.some((ex) => normRel === ex || normRel.endsWith(`/${ex}`));

  for (const b of blocks) {
    const selParts = b.selector.split(',').map((s) => s.trim()).filter(Boolean);
    const hasBorderOk = hasValidDirectiveComment(b.rawBody, 'border-ok');
    const isRestingControl = !isBorderExempt && selParts.some((p) => isR44RestingInputSelector(p));

    const decls = b.cleanBody.split(';');
    for (const rawDecl of decls) {
      const decl = rawDecl.trim();
      if (!decl) continue;
      const colonIdx = decl.indexOf(':');
      if (colonIdx === -1) continue;
      const prop = decl.substring(0, colonIdx).trim().toLowerCase();
      const val = decl.substring(colonIdx + 1).trim();
      if (!val) continue;

      // R44.4b: prohibir referencia sin fallback a variable fantasma --border-strong
      if (/var\(\s*--border-strong\s*\)/i.test(val)) {
        count++;
      }

      // R44.4a: en reposo, controles de formulario no pueden usar var(--border) ni var(--surface-alt) en border/border-color
      if (isRestingControl && !hasBorderOk && (prop === 'border' || prop === 'border-color')) {
        if (/var\(\s*--(?:border|surface-alt)\s*(?:,|\))/i.test(val)) {
          count++;
        }
      }
    }
  }

  return count;
}

// Utilidades AST para R44 (parte TSX)
const R44_NATIVE_LABELABLE_TAGS = new Set(['input', 'textarea', 'select']);
const R44_INTERACTIVE_IN_LABEL_TAGS = new Set([
  'input',
  'textarea',
  'select',
  'button',
  'Button',
  'IconButton',
  'CategoriaSelector',
  'SelectInput',
  'DateInput',
  'TimeInput',
  'MontoInput',
  'ColorPicker',
  'Field',
  'Input',
  'Textarea',
  'Switch',
  'Checkbox',
  'SegmentedControl',
  'PhoneCountrySelect',
]);

const R44_ARIA_NAMED_ROLES = new Set(['switch', 'checkbox', 'listbox', 'radiogroup']);
const R44_TEXT_COMPONENTS = new Set(['MontoFit', 'TextoConAyuda']);

function getJsxAttrR44(openEl, name, sf) {
  for (const prop of openEl.attributes.properties) {
    if (ts.isJsxAttribute(prop) && prop.name && prop.name.getText(sf) === name) {
      return prop;
    }
  }
  return null;
}

function hasJsxSpreadR44(openEl) {
  return openEl.attributes.properties.some((prop) => ts.isJsxSpreadAttribute(prop));
}

function getJsxAttrStaticStringR44(attr, sf) {
  if (!attr || !attr.initializer) return null;
  if (ts.isStringLiteral(attr.initializer)) return attr.initializer.text;
  if (ts.isJsxExpression(attr.initializer) && attr.initializer.expression) {
    const expr = attr.initializer.expression;
    if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) {
      return expr.text;
    }
  }
  return null;
}

function getJsxAttrExprKeyR44(attr, sf) {
  if (!attr || !attr.initializer) return null;
  const staticStr = getJsxAttrStaticStringR44(attr, sf);
  if (staticStr !== null) return `str:${staticStr}`;
  if (ts.isJsxExpression(attr.initializer) && attr.initializer.expression) {
    return `expr:${attr.initializer.expression.getText(sf).replace(/\s+/g, '')}`;
  }
  return null;
}

function isPasswordTypeAttrR44(attr, sf) {
  if (!attr || !attr.initializer) return false;
  const staticStr = getJsxAttrStaticStringR44(attr, sf);
  if (staticStr !== null) return staticStr === 'password';
  const raw = attr.initializer.getText(sf);
  return /['"]password['"]/.test(raw);
}

function isNegativeOneAttrR44(attr, sf) {
  if (!attr || !attr.initializer) return false;
  if (ts.isStringLiteral(attr.initializer)) return attr.initializer.text.trim() === '-1';
  if (ts.isJsxExpression(attr.initializer) && attr.initializer.expression) {
    const txt = attr.initializer.expression.getText(sf).replace(/\s+/g, '');
    return txt === '-1' || txt === "'-1'" || txt === '"-1"';
  }
  return false;
}

function hasTsxDirectiveNearNode(sf, contentLines, node, tag) {
  const startLine = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line;
  const endLine = sf.getLineAndCharacterOfPosition(node.getEnd()).line;
  const from = Math.max(0, startLine - 2);
  const to = Math.min(contentLines.length - 1, Math.max(startLine, Math.min(endLine, startLine + 2)));
  const snippet = contentLines.slice(from, to + 1).join('\n');
  if (hasValidDirectiveComment(snippet, tag)) return true;
  if (hasValidDirectiveComment(node.getText(sf), tag)) return true;
  return false;
}

// Cuenta controles etiquetables e interactivos dentro de un <label> respetando ramas excluyentes (ternarios)
function countControlsInLabelR44(node, sf) {
  if (!node) return { nativeLabelable: 0, totalInteractive: 0 };

  if (ts.isConditionalExpression(node)) {
    const t = countControlsInLabelR44(node.whenTrue, sf);
    const f = countControlsInLabelR44(node.whenFalse, sf);
    return {
      nativeLabelable: Math.max(t.nativeLabelable, f.nativeLabelable),
      totalInteractive: Math.max(t.totalInteractive, f.totalInteractive),
    };
  }

  if (ts.isJsxSelfClosingElement(node) || ts.isJsxElement(node)) {
    const open = ts.isJsxElement(node) ? node.openingElement : node;
    const tag = open.tagName.getText(sf);
    const typeStr = getJsxAttrStaticStringR44(getJsxAttrR44(open, 'type', sf), sf);
    const isHiddenInput = tag === 'input' && typeStr === 'hidden';

    let nativeLabelable = !isHiddenInput && R44_NATIVE_LABELABLE_TAGS.has(tag) ? 1 : 0;
    // Componentes compuestos como CategoriaSelector agrupan múltiples elementos interactivos internos
    let totalInteractive = 0;
    if (!isHiddenInput && R44_INTERACTIVE_IN_LABEL_TAGS.has(tag)) {
      totalInteractive = tag === 'CategoriaSelector' ? 2 : 1;
    }

    if (ts.isJsxElement(node)) {
      for (const ch of node.children) {
        const sub = countControlsInLabelR44(ch, sf);
        nativeLabelable += sub.nativeLabelable;
        totalInteractive += sub.totalInteractive;
      }
    }
    return { nativeLabelable, totalInteractive };
  }

  let nativeLabelable = 0;
  let totalInteractive = 0;
  ts.forEachChild(node, (ch) => {
    const sub = countControlsInLabelR44(ch, sf);
    nativeLabelable += sub.nativeLabelable;
    totalInteractive += sub.totalInteractive;
  });
  return { nativeLabelable, totalInteractive };
}

// Verifica si un nodo JSX tiene texto visible directo (análogo a AC.10 en accesibilidad.test.ts)
function exprCanHaveTextR44(expr, sf) {
  if (ts.isParenthesizedExpression(expr)) return exprCanHaveTextR44(expr.expression, sf);
  if (ts.isJsxElement(expr)) return elementHasVisibleTextR44(expr, sf);
  if (ts.isJsxSelfClosingElement(expr)) {
    return R44_TEXT_COMPONENTS.has(expr.tagName.getText(sf));
  }
  if (ts.isJsxFragment(expr)) return childrenHaveVisibleTextR44(expr.children, sf);
  if (ts.isConditionalExpression(expr)) {
    return exprCanHaveTextR44(expr.whenTrue, sf) || exprCanHaveTextR44(expr.whenFalse, sf);
  }
  if (ts.isBinaryExpression(expr)) return exprCanHaveTextR44(expr.right, sf);
  if (
    expr.kind === ts.SyntaxKind.NullKeyword ||
    expr.kind === ts.SyntaxKind.FalseKeyword ||
    expr.kind === ts.SyntaxKind.TrueKeyword ||
    expr.kind === ts.SyntaxKind.UndefinedKeyword
  ) {
    return false;
  }
  return true;
}

function elementHasVisibleTextR44(el, sf) {
  const open = el.openingElement;
  const tag = open.tagName.getText(sf);
  if (tag === 'svg') return false;
  const ariaHidden = getJsxAttrStaticStringR44(getJsxAttrR44(open, 'aria-hidden', sf), sf);
  if (ariaHidden === 'true') return false;
  if (R44_TEXT_COMPONENTS.has(tag)) return true;
  return childrenHaveVisibleTextR44(el.children, sf);
}

function childrenHaveVisibleTextR44(children, sf) {
  for (const ch of children) {
    if (ts.isJsxText(ch)) {
      if (ch.getText(sf).trim().length > 0) return true;
    } else if (ts.isJsxElement(ch)) {
      if (elementHasVisibleTextR44(ch, sf)) return true;
    } else if (ts.isJsxSelfClosingElement(ch)) {
      if (R44_TEXT_COMPONENTS.has(ch.tagName.getText(sf))) return true;
    } else if (ts.isJsxFragment(ch)) {
      if (childrenHaveVisibleTextR44(ch.children, sf)) return true;
    } else if (ts.isJsxExpression(ch) && ch.expression) {
      if (exprCanHaveTextR44(ch.expression, sf)) return true;
    }
  }
  return false;
}

// Recolecta funciones declaradas en el archivo para resolver onPaste={fn} y onSubmit={fn}
function collectNamedFunctionsR44(sf) {
  const fnMap = new Map();
  const visit = (node) => {
    if (ts.isFunctionDeclaration(node) && node.name && node.body) {
      fnMap.set(node.name.text, node);
    } else if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      const init = node.initializer;
      if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) {
        fnMap.set(node.name.text, init);
      } else if (ts.isCallExpression(init) && init.arguments.length > 0) {
        const firstArg = init.arguments[0];
        if (ts.isArrowFunction(firstArg) || ts.isFunctionExpression(firstArg)) {
          fnMap.set(node.name.text, firstArg);
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return fnMap;
}

// Verifica si un <form> contiene descendientes con validación nativa HTML5 (required, min, max, pattern, type email/number)
function formHasNativeValidationDescendantsR44(formNode, sf) {
  let found = false;
  const visit = (node) => {
    if (found) return;
    if (node !== formNode && (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node))) {
      for (const prop of node.attributes.properties) {
        if (!ts.isJsxAttribute(prop) || !prop.name) continue;
        const attrName = prop.name.getText(sf);
        if (attrName === 'required' || attrName === 'min' || attrName === 'max' || attrName === 'pattern') {
          found = true;
          return;
        }
        if (attrName === 'type') {
          const typeStr = getJsxAttrStaticStringR44(prop, sf);
          if (typeStr === 'email' || typeStr === 'number') {
            found = true;
            return;
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(formNode);
  return found;
}

const R44_LOADING_GUARD_RE =
  /\bif\s*\([^)]*\b(?:loading|isSubmitting|isSaving|saving|reenvioLoading|submitting|guardando|isLoading|isPending|enviando|busy)[a-zA-Z0-9_]*\b[^)]*\)\s*(?:\{\s*)?return\b/;

// Determina si un handler local es navegación síncrona entre pasos de wizard (no realiza envío/mutación)
function isPureStepNavigationHandlerR44(fnNode, sf) {
  const txt = fnNode.getText(sf);
  if (/\basync\b/.test(txt) || /\bawait\b/.test(txt)) return false;
  if (/\.mutate\b|Service\b|\bapi\.|\bfetch\s*\(/i.test(txt)) return false;
  if (/\b(?:onSubmit|handleSubmit|handleConfirm)\s*\(/.test(txt)) return false;
  if (/\bset(?:IsSubmitting|Loading|Saving|Submitting|Guardando)[a-zA-Z0-9_]*\s*\(\s*true\b/i.test(txt)) {
    return false;
  }
  if (/SET_FIELD[^}]*isSubmitting/i.test(txt)) return false;
  return true;
}

function checkHandlerHasSubmitGuardR44(expr, fnMap, sf, contentLines) {
  if (!expr) return true;

  // Resolver identificador (ej. onSubmit={handleSubmit})
  if (ts.isIdentifier(expr)) {
    const fnNode = fnMap.get(expr.text);
    if (!fnNode) return true; // Prop externa (ej. onSubmit={onSubmit}) — la guarda reside en el consumidor
    if (hasTsxDirectiveNearNode(sf, contentLines, fnNode, 'submit-ok')) return true;
    if (isPureStepNavigationHandlerR44(fnNode, sf)) return true;
    const bodyText = fnNode.getText(sf);
    return R44_LOADING_GUARD_RE.test(bodyText);
  }

  // Resolver función inline (ej. onSubmit={(e) => { ... }})
  if (ts.isArrowFunction(expr) || ts.isFunctionExpression(expr)) {
    if (hasTsxDirectiveNearNode(sf, contentLines, expr, 'submit-ok')) return true;
    const bodyText = expr.getText(sf);
    if (R44_LOADING_GUARD_RE.test(bodyText)) return true;

    // Si es un wrapper simple que solo delega en otro handler del mismo archivo, inspeccionar ese handler
    let delegatedPassed = false;
    let foundDelegated = false;
    const visitCalls = (n) => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression)) {
        const callee = fnMap.get(n.expression.text);
        if (callee) {
          foundDelegated = true;
          if (
            hasTsxDirectiveNearNode(sf, contentLines, callee, 'submit-ok') ||
            isPureStepNavigationHandlerR44(callee, sf) ||
            R44_LOADING_GUARD_RE.test(callee.getText(sf))
          ) {
            delegatedPassed = true;
          }
        }
      }
      ts.forEachChild(n, visitCalls);
    };
    visitCalls(expr.body);
    if (foundDelegated) return delegatedPassed;

    // Si el onSubmit inline solo hace preventDefault() sin disparar envío (ej. formularios de búsqueda/filtro)
    const stripped = bodyText.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    if (
      /preventDefault\s*\(\s*\)/.test(stripped) &&
      !/\bawait\b/.test(stripped) &&
      !/\.mutate\b/.test(stripped)
    ) {
      // Comprobar que no invoca ninguna llamada distinta a preventDefault/stopPropagation/blur/trim
      const calls = stripped.match(/\b([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\(/g) || [];
      const nonPassive = calls.filter(
        (c) => !/^(?:preventDefault|stopPropagation|blur|trim)\s*\($/.test(c),
      );
      if (nonPassive.length === 0) return true;
    }

    return false;
  }

  return true;
}

// Helper R44 (parte TSX): R44.1, R44.2, R44.3 y R44.4 (guard de doble envío)
function checkR44Tsx(filePath, normRel, content) {
  if (normRel.includes('.test.') || normRel.includes('.spec.')) return 0;

  // BalanceCard.tsx es intocable por norma permanente (CLAUDE.md, excepciones permanentes); se exime su role="listbox" en R44.2
  const isBalanceCardUntouchable =
    normRel === 'components/dashboard/BalanceCard/BalanceCard.tsx' ||
    normRel.endsWith('/BalanceCard.tsx');

  // Primitivas genéricas de ui/ que reenvían {...props} (aria-label / aria-describedby / id) desde el consumidor
  const isGenericUiInputPrimitive = normRel === 'components/ui/Input/Input.tsx';

  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const contentLines = content.split(/\r?\n/);
  const fnMap = collectNamedFunctionsR44(sf);

  // Recolectar todos los htmlFor de <label> en el archivo para validar R44.1
  const labelHtmlForKeys = new Set();
  const collectLabels = (node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      if (node.tagName.getText(sf) === 'label') {
        const key = getJsxAttrExprKeyR44(getJsxAttrR44(node, 'htmlFor', sf), sf);
        if (key) labelHtmlForKeys.add(key);
      }
    }
    ts.forEachChild(node, collectLabels);
  };
  collectLabels(sf);

  // Detectar si el archivo maneja un estado de carga de envío (para R44.4 doble submit)
  const hasLoadingState =
    /\b(?:loading|isSubmitting|isSaving|saving|reenvioLoading)\b/.test(content);

  let count = 0;

  const visit = (node, ctx) => {
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const open = ts.isJsxElement(node) ? node.openingElement : node;
      const tag = open.tagName.getText(sf);
      const hasFormOk = hasTsxDirectiveNearNode(sf, contentLines, node, 'form-ok');
      const roleAttr = getJsxAttrR44(open, 'role', sf);
      const roleStr = getJsxAttrStaticStringR44(roleAttr, sf);

      // ── R44.1: <label> válido ──
      if (tag === 'label' && !hasFormOk) {
        const hasHtmlFor = Boolean(getJsxAttrR44(open, 'htmlFor', sf));
        const counts = ts.isJsxElement(node)
          ? countControlsInLabelR44(node, sf)
          : { nativeLabelable: 0, totalInteractive: 0 };

        // Prohibido <label> sin htmlFor cuando no envuelve directamente un control etiquetable
        if (!hasHtmlFor && counts.nativeLabelable === 0) {
          count++;
        }
        // Prohibido <label> que envuelva más de un elemento interactivo/etiquetable
        if (counts.totalInteractive > 1) {
          count++;
        }
      }

      // ── R44.1: Todo <input> (salvo hidden/file) y <textarea> con nombre accesible ──
      if ((tag === 'input' || tag === 'textarea') && !hasFormOk) {
        const typeAttr = getJsxAttrR44(open, 'type', sf);
        const typeStr = getJsxAttrStaticStringR44(typeAttr, sf);
        const skipHiddenOrFile = tag === 'input' && (typeStr === 'hidden' || typeStr === 'file');

        if (!skipHiddenOrFile) {
          const hasAriaName =
            Boolean(getJsxAttrR44(open, 'aria-label', sf)) ||
            Boolean(getJsxAttrR44(open, 'aria-labelledby', sf));
          const idKey = getJsxAttrExprKeyR44(getJsxAttrR44(open, 'id', sf), sf);
          const hasLinkedLabel = Boolean(idKey && labelHtmlForKeys.has(idKey));
          const forwardsViaSpread = isGenericUiInputPrimitive && hasJsxSpreadR44(open);

          if (!ctx.inLabel && !hasAriaName && !hasLinkedLabel && !forwardsViaSpread) {
            count++;
          }
        }
      }

      // ── R44.2a y R44.2b: WCAG 3.3.8 en contraseñas (onPaste sin preventDefault y autoComplete obligatorio) ──
      if ((tag === 'input' || tag === 'Field') && !hasFormOk) {
        const typeAttr = getJsxAttrR44(open, 'type', sf);
        if (isPasswordTypeAttrR44(typeAttr, sf)) {
          // Prohibido onPaste con preventDefault()
          const onPasteAttr = getJsxAttrR44(open, 'onPaste', sf);
          if (onPasteAttr && onPasteAttr.initializer && ts.isJsxExpression(onPasteAttr.initializer) && onPasteAttr.initializer.expression) {
            const pExpr = onPasteAttr.initializer.expression;
            let blocksPaste = /\.preventDefault\s*\(/.test(pExpr.getText(sf));
            if (!blocksPaste && ts.isIdentifier(pExpr)) {
              const fnNode = fnMap.get(pExpr.text);
              if (fnNode && /\.preventDefault\s*\(/.test(fnNode.getText(sf))) {
                blocksPaste = true;
              }
            }
            if (blocksPaste) {
              count++;
            }
          }

          // Obligatorio autoComplete="current-password" o "new-password"
          const acAttr = getJsxAttrR44(open, 'autoComplete', sf);
          let hasValidAc = false;
          if (acAttr && acAttr.initializer) {
            const acStatic = getJsxAttrStaticStringR44(acAttr, sf);
            if (acStatic === 'current-password' || acStatic === 'new-password') {
              hasValidAc = true;
            } else {
              const acRaw = acAttr.initializer.getText(sf);
              if (/['"](?:current-password|new-password)['"]/.test(acRaw) || /\bautoComplete\b/.test(acRaw)) {
                hasValidAc = true;
              }
            }
          }
          if (!hasValidAc) {
            count++;
          }
        }
      }

      // ── R44.2c: Prohibido tabIndex={-1} en botones de visibilidad de contraseña o acciones de campo en formularios ──
      if ((tag === 'button' || tag === 'IconButton' || tag === 'Button') && !hasFormOk) {
        const tabIdxAttr = getJsxAttrR44(open, 'tabIndex', sf);
        if (isNegativeOneAttrR44(tabIdxAttr, sf)) {
          const openText = open.getText(sf);
          const isFieldOrPasswordAction =
            ctx.inForm ||
            /(?:contrase|password|mostrar|ocultar|visib|limpiar|clear|ojo|eye|rightSlot)/i.test(openText);
          if (isFieldOrPasswordAction) {
            count++;
          }
        }
      }

      // ── R44.2d: Todo <input>/<textarea> con aria-invalid debe declarar también aria-describedby ──
      if ((tag === 'input' || tag === 'textarea') && !hasFormOk) {
        if (getJsxAttrR44(open, 'aria-invalid', sf)) {
          const hasDescribedBy = Boolean(getJsxAttrR44(open, 'aria-describedby', sf));
          const forwardsViaSpread = isGenericUiInputPrimitive && hasJsxSpreadR44(open);
          if (!hasDescribedBy && !forwardsViaSpread) {
            count++;
          }
        }
      }

      // ── R44.2e: Prohibido anidar <input> dentro de cualquier role="button", y prohibido <button>/<IconButton>
      //            dentro de role="button" en formularios o controles de components/ui/** (previene regresión DateInput móvil) ──
      if (ctx.inRoleButton && !hasFormOk) {
        if (tag === 'input') {
          count++;
        } else if (
          (tag === 'button' || tag === 'IconButton' || tag === 'Button') &&
          (ctx.inForm || normRel.startsWith('components/ui/'))
        ) {
          count++;
        }
      }

      // ── R44.2f: role="switch"|"checkbox"|"listbox"|"radiogroup" sin texto interno directo exige aria-label/aria-labelledby ──
      if (roleStr && R44_ARIA_NAMED_ROLES.has(roleStr) && !hasFormOk && !isBalanceCardUntouchable) {
        const hasAriaName =
          Boolean(getJsxAttrR44(open, 'aria-label', sf)) ||
          Boolean(getJsxAttrR44(open, 'aria-labelledby', sf));
        const hasDirectText = ts.isJsxElement(node) && childrenHaveVisibleTextR44(node.children, sf);
        if (!hasAriaName && !hasDirectText && !hasJsxSpreadR44(open)) {
          count++;
        }
      }

      // ── R44.3a: Todo <input type="number"> debe declarar inputMode="decimal" o "numeric" ──
      if ((tag === 'input' || tag === 'Input' || tag === 'Field') && !hasFormOk) {
        const typeStr = getJsxAttrStaticStringR44(getJsxAttrR44(open, 'type', sf), sf);
        if (typeStr === 'number') {
          const imAttr = getJsxAttrR44(open, 'inputMode', sf);
          const imStatic = getJsxAttrStaticStringR44(imAttr, sf);
          const imRaw = imAttr && imAttr.initializer ? imAttr.initializer.getText(sf) : '';
          const hasValidInputMode =
            imStatic === 'decimal' ||
            imStatic === 'numeric' ||
            /['"](?:decimal|numeric)['"]/.test(imRaw);
          if (!hasValidInputMode) {
            count++;
          }
        }
      }

      // ── R44.3b: Todo <input> de búsqueda debe declarar enterKeyHint="search" ──
      if ((tag === 'input' || tag === 'Input') && !hasFormOk) {
        const typeStr = getJsxAttrStaticStringR44(getJsxAttrR44(open, 'type', sf), sf);
        const placeholderStr = getJsxAttrStaticStringR44(getJsxAttrR44(open, 'placeholder', sf), sf) || '';
        const ariaLabelStr = getJsxAttrStaticStringR44(getJsxAttrR44(open, 'aria-label', sf), sf) || '';
        const isSearchInput =
          typeStr === 'search' ||
          /buscar|search/i.test(placeholderStr) ||
          /buscar|search/i.test(ariaLabelStr);

        if (isSearchInput) {
          const ekhAttr = getJsxAttrR44(open, 'enterKeyHint', sf);
          const ekhStatic = getJsxAttrStaticStringR44(ekhAttr, sf);
          const ekhRaw = ekhAttr && ekhAttr.initializer ? ekhAttr.initializer.getText(sf) : '';
          if (ekhStatic !== 'search' && !/['"]search['"]/.test(ekhRaw)) {
            count++;
          }
        }
      }

      // ── R44.3c y R44.4c: <form> con noValidate y guarda anti-doble envío ──
      if (tag === 'form' && ts.isJsxElement(node)) {
        // R44.3c: si tiene descendientes con validación nativa HTML5, exige noValidate
        if (!hasFormOk && formHasNativeValidationDescendantsR44(node, sf)) {
          if (!getJsxAttrR44(open, 'noValidate', sf)) {
            count++;
          }
        }

        // R44.4c: si el archivo tiene estado de carga y el form tiene onSubmit, exige guarda temprana
        if (hasLoadingState) {
          const onSubmitAttr = getJsxAttrR44(open, 'onSubmit', sf);
          if (
            onSubmitAttr &&
            onSubmitAttr.initializer &&
            ts.isJsxExpression(onSubmitAttr.initializer) &&
            onSubmitAttr.initializer.expression &&
            !hasTsxDirectiveNearNode(sf, contentLines, node, 'submit-ok')
          ) {
            const hasGuard = checkHandlerHasSubmitGuardR44(
              onSubmitAttr.initializer.expression,
              fnMap,
              sf,
              contentLines,
            );
            if (!hasGuard) {
              count++;
            }
          }
        }
      }

      const nextCtx = {
        inLabel: ctx.inLabel || tag === 'label',
        inForm: ctx.inForm || tag === 'form',
        inRoleButton: ctx.inRoleButton || roleStr === 'button',
      };
      if (ts.isJsxElement(node)) {
        for (const ch of node.children) {
          visit(ch, nextCtx);
        }
      }
      return;
    }

    ts.forEachChild(node, (ch) => visit(ch, ctx));
  };

  visit(sf, { inLabel: false, inForm: false, inRoleButton: false });
  return count;
}

// ── Reglas R45, R46 y R47: Sistema Unificado de Motion (Prioridad 3, Tanda 7) ──

const R45_EXEMPT_FILES = [
  'styles/tokens.css',
  'BalanceCard.module.css',
  'SegmentedControl.module.css',
];

const R45_PROPS = new Set([
  'transition',
  'transition-duration',
  'transition-timing-function',
  'animation',
  'animation-duration',
  'animation-timing-function',
]);

const R46_FORBIDDEN_PROPS = new Set([
  'width',
  'min-width',
  'max-width',
  'height',
  'min-height',
  'max-height',
  'margin',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'padding',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'top',
  'left',
  'right',
  'bottom',
  'background-position',
  'font-weight',
]);

function splitCssCommaTopLevel(val) {
  const parts = [];
  let cur = '';
  let depth = 0;
  for (let i = 0; i < val.length; i++) {
    const ch = val[i];
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;
    if (ch === ',' && depth === 0) {
      parts.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

// Extrae pares { prop, val, rawWithLineComment } dentro de un bloque CSS crudo (sin sub-bloques)
function extractRawDeclarations(rawBody) {
  const decls = [];
  let i = 0;
  const n = rawBody.length;
  while (i < n) {
    // Saltar espacios y comentarios previos
    while (i < n) {
      if (/\s/.test(rawBody[i])) {
        i++;
      } else if (rawBody[i] === '/' && rawBody[i + 1] === '*') {
        const endC = rawBody.indexOf('*/', i + 2);
        if (endC === -1) return decls;
        i = endC + 2;
      } else {
        break;
      }
    }
    if (i >= n) break;
    const start = i;
    let depth = 0;
    while (i < n) {
      if (rawBody[i] === '/' && rawBody[i + 1] === '*') {
        const endC = rawBody.indexOf('*/', i + 2);
        if (endC === -1) {
          i = n;
          break;
        }
        i = endC + 2;
        continue;
      }
      if (rawBody[i] === '(') depth++;
      else if (rawBody[i] === ')' && depth > 0) depth--;
      else if (rawBody[i] === ';' && depth === 0) {
        i++;
        break;
      }
      i++;
    }
    const rawDecl = rawBody.slice(start, i);
    // Incluir comentario en la misma línea después del ';' (ej. `transition: ...; /* motion-ok: ... */`)
    let trailingComment = '';
    const nlIdx = rawBody.indexOf('\n', i);
    const restOfLine = nlIdx === -1 ? rawBody.slice(i) : rawBody.slice(i, nlIdx);
    if (restOfLine.includes('/*')) {
      trailingComment = restOfLine;
    }
    // También revisar si la línea inmediatamente anterior al inicio de la declaración tiene comentario
    let leadingComment = '';
    const prevNl = rawBody.lastIndexOf('\n', start - 1);
    if (prevNl !== -1) {
      const prevPrevNl = rawBody.lastIndexOf('\n', prevNl - 1);
      const prevLine = rawBody.slice(prevPrevNl + 1, prevNl);
      if (prevLine.includes('/*')) {
        leadingComment = prevLine;
      }
    }

    const cleanDecl = stripCssComments(rawDecl).replace(/;$/, '').trim();
    const colonIdx = cleanDecl.indexOf(':');
    if (colonIdx !== -1) {
      const prop = cleanDecl.slice(0, colonIdx).trim().toLowerCase();
      const val = cleanDecl.slice(colonIdx + 1).trim();
      decls.push({
        prop,
        val,
        rawContext: `${leadingComment}\n${rawDecl}${trailingComment}`,
      });
    }
  }
  return decls;
}

// Extrae todos los bloques hoja (sin sub-bloques) con su rawBody y ruta de @rules envolventes
function parseLeafBlocksWithContext(css, parentAtRules = []) {
  const results = [];
  let i = 0;
  const n = css.length;
  while (i < n) {
    // Buscar la próxima '{' ignorando comentarios
    let braceOpen = -1;
    let scan = i;
    while (scan < n) {
      if (css[scan] === '/' && css[scan + 1] === '*') {
        const endC = css.indexOf('*/', scan + 2);
        if (endC === -1) break;
        scan = endC + 2;
        continue;
      }
      if (css[scan] === '{') {
        braceOpen = scan;
        break;
      }
      scan++;
    }
    if (braceOpen === -1) break;
    const rawHeader = css.slice(i, braceOpen);
    const cleanHeader = stripCssComments(rawHeader).trim();
    let depth = 1;
    let j = braceOpen + 1;
    while (j < n && depth > 0) {
      if (css[j] === '/' && css[j + 1] === '*') {
        const endC = css.indexOf('*/', j + 2);
        if (endC === -1) {
          j = n;
          break;
        }
        j = endC + 2;
        continue;
      }
      if (css[j] === '{') depth++;
      else if (css[j] === '}') depth--;
      j++;
    }
    const rawBody = css.slice(braceOpen + 1, j - 1);
    const cleanBody = stripCssComments(rawBody);
    if (cleanBody.includes('{')) {
      results.push(...parseLeafBlocksWithContext(rawBody, [...parentAtRules, cleanHeader]));
    } else {
      results.push({
        selector: cleanHeader,
        rawHeader,
        rawBody,
        cleanBody,
        atRules: parentAtRules,
      });
    }
    i = j;
  }
  return results;
}

function isAllowedR45Duration(durStr) {
  const d = durStr.toLowerCase();
  return d === '0s' || d === '0ms' || d === '0.0s' || d === '0.0ms' || d === '0.01ms' || d === '5000s';
}

function checkR45Css(normRel, content) {
  if (R45_EXEMPT_FILES.some((ex) => normRel === ex || normRel.endsWith(`/${ex}`))) {
    return 0;
  }
  let count = 0;
  const blocks = parseLeafBlocksWithContext(content);
  for (const b of blocks) {
    // Ignorar @keyframes internos (solo propiedades de transición/animación)
    if (b.atRules.some((at) => /^@keyframes\b/i.test(at))) continue;
    const decls = extractRawDeclarations(b.rawBody);
    const blockHasInfiniteAnim = decls.some(
      (d) =>
        (d.prop === 'animation-iteration-count' && /\binfinite\b/i.test(d.val)) ||
        (d.prop === 'animation' && /\binfinite\b/i.test(d.val)),
    );

    for (const d of decls) {
      if (!R45_PROPS.has(d.prop)) continue;
      if (hasValidDirectiveComment(d.rawContext, 'motion-ok')) continue;

      const cleanVal = d.val.replace(/!important/gi, '').trim();
      if (/^(?:none|inherit|initial|unset)$/i.test(cleanVal)) continue;

      const valNoVar = stripVarFunctions(cleanVal);
      let hasViolation = false;

      // 1. Duraciones literales (salvo 0s, 0ms, 0.01ms y 5000s)
      const durRe = /(?<![a-zA-Z0-9_-])(\d+(?:\.\d+)?m?s)(?![a-zA-Z0-9_-])/gi;
      let dm;
      while ((dm = durRe.exec(valNoVar)) !== null) {
        if (!isAllowedR45Duration(dm[1])) {
          hasViolation = true;
          break;
        }
      }

      // 2. Curvas literales: ease, ease-in, ease-out, ease-in-out, cubic-bezier(...)
      if (!hasViolation) {
        if (/\bcubic-bezier\s*\(/i.test(valNoVar)) {
          hasViolation = true;
        } else if (/(?<![a-zA-Z0-9_-])ease(?:-in-out|-in|-out)?(?![a-zA-Z0-9_-])/i.test(valNoVar)) {
          hasViolation = true;
        } else if (/(?<![a-zA-Z0-9_-])linear(?![a-zA-Z0-9_-])/i.test(valNoVar)) {
          // linear solo permitido en animation* con infinite
          const isAnimProp = d.prop.startsWith('animation');
          const hasInfiniteHere = /\binfinite\b/i.test(cleanVal) || blockHasInfiniteAnim;
          if (!(isAnimProp && hasInfiniteHere)) {
            hasViolation = true;
          }
        }
      }

      if (hasViolation) {
        count++;
      }
    }
  }
  return count;
}

function checkR46Css(normRel, content) {
  if (normRel.endsWith('BalanceCard.module.css') || normRel.endsWith('SegmentedControl.module.css')) return 0;
  let count = 0;
  const blocks = parseLeafBlocksWithContext(content);
  for (const b of blocks) {
    const inKeyframes = b.atRules.some((at) => /^@keyframes\b/i.test(at));
    const decls = extractRawDeclarations(b.rawBody);

    if (inKeyframes) {
      for (const d of decls) {
        if (hasValidDirectiveComment(d.rawContext, 'layout-motion-ok')) continue;
        if (R46_FORBIDDEN_PROPS.has(d.prop)) {
          count++;
        }
      }
    } else {
      for (const d of decls) {
        if (d.prop !== 'transition' && d.prop !== 'transition-property') continue;
        if (hasValidDirectiveComment(d.rawContext, 'layout-motion-ok')) continue;
        const cleanVal = d.val.replace(/!important/gi, '').trim();
        if (/^(?:none|inherit|initial|unset)$/i.test(cleanVal)) continue;

        const items = splitCssCommaTopLevel(cleanVal);
        for (const item of items) {
          const toks = splitCssTokens(item);
          if (toks.some((t) => R46_FORBIDDEN_PROPS.has(t.toLowerCase()))) {
            count++;
          }
        }
      }
    }
  }
  return count;
}

function checkR47ReducedMotionCss(normRel, content) {
  if (
    normRel.endsWith('BalanceCard.module.css') ||
    normRel.endsWith('SegmentedControl.module.css') ||
    normRel === 'styles/tokens.css' ||
    normRel.endsWith('/styles/tokens.css')
  ) {
    return 0;
  }

  const blocks = parseLeafBlocksWithContext(content);
  let usesTransition = false;
  let usesAnimation = false;
  let reducedCoversTransition = false;
  let reducedCoversAnimation = false;

  for (const b of blocks) {
    const isReduced = b.atRules.some((at) => /prefers-reduced-motion\s*:\s*reduce/i.test(at));
    const inKeyframes = b.atRules.some((at) => /^@keyframes\b/i.test(at));
    if (inKeyframes) continue;

    const decls = extractRawDeclarations(b.rawBody);
    for (const d of decls) {
      const val = d.val.replace(/!important/gi, '').trim().toLowerCase();
      if (isReduced) {
        if (d.prop === 'transition' || d.prop === 'transition-duration') {
          reducedCoversTransition = true;
        }
        if (d.prop === 'animation' || d.prop === 'animation-duration' || d.prop === 'animation-play-state') {
          reducedCoversAnimation = true;
        }
      } else {
        if (
          (d.prop === 'transition' || d.prop === 'transition-duration') &&
          val !== 'none' &&
          val !== '0s' &&
          val !== '0ms' &&
          val !== '0.01ms'
        ) {
          usesTransition = true;
        }
        if ((d.prop === 'animation' || d.prop === 'animation-name') && val !== 'none') {
          usesAnimation = true;
        }
      }
    }
  }

  let count = 0;
  if (usesTransition && !reducedCoversTransition) count++;
  if (usesAnimation && !reducedCoversAnimation) count++;
  return count;
}

// Recolecta archivos .ts/.tsx no-test para validar referencias a @keyframes (R47)
function collectAllSourceFilesForKeyframes(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== '.git' && entry.name !== 'dist') {
        results.push(...collectAllSourceFilesForKeyframes(fullPath));
      }
    } else if (entry.isFile()) {
      if (
        (entry.name.endsWith('.css') || entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) &&
        !entry.name.includes('.test.') &&
        !entry.name.includes('.spec.')
      ) {
        results.push(fullPath);
      }
    }
  }
  return results;
}

// Auditoría global de @keyframes duplicados entre archivos y @keyframes muertos (R47)
function auditR47CrossFileKeyframes(rootDir, cssFiles) {
  const kfFilesByName = new Map();
  const kfDefRe = /@keyframes\s+([a-zA-Z0-9_-]+)\s*\{/g;

  for (const { relPath, content } of cssFiles) {
    if (relPath.endsWith('BalanceCard.module.css')) continue;
    const clean = stripCssComments(content);
    const seenInFile = new Set();
    let m;
    kfDefRe.lastIndex = 0;
    while ((m = kfDefRe.exec(clean)) !== null) {
      const name = m[1];
      if (seenInFile.has(name)) continue;
      seenInFile.add(name);
      if (!kfFilesByName.has(name)) kfFilesByName.set(name, []);
      kfFilesByName.get(name).push(relPath);
    }
  }

  const extraR47ByFile = new Map();
  const addR47 = (relPath) => {
    extraR47ByFile.set(relPath, (extraR47ByNameSafe(extraR47ByFile, relPath)) + 1);
  };

  // 1. Duplicados entre archivos distintos (> 1 archivo define el mismo @keyframes)
  for (const [, filesList] of kfFilesByName.entries()) {
    if (filesList.length > 1) {
      for (const relPath of filesList) {
        addR47(relPath);
      }
    }
  }

  // 2. Huérfanos / muertos (0 referencias en todo src/)
  const allSrcFiles = collectAllSourceFilesForKeyframes(rootDir);
  const corpusChunks = [];
  for (const fp of allSrcFiles) {
    let text;
    try {
      text = fs.readFileSync(fp, 'utf-8');
    } catch {
      continue;
    }
    if (fp.endsWith('.css')) {
      // Quitar los encabezados `@keyframes <name>` para no auto-contar la propia definición
      const clean = stripCssComments(text).replace(/@keyframes\s+[a-zA-Z0-9_-]+/g, '');
      corpusChunks.push(clean);
    } else {
      corpusChunks.push(text);
    }
  }
  const fullCorpus = corpusChunks.join('\n');

  for (const [kfName, filesList] of kfFilesByName.entries()) {
    const usageRe = new RegExp(`(?<![a-zA-Z0-9_-])${kfName}(?![a-zA-Z0-9_-])`);
    if (!usageRe.test(fullCorpus)) {
      for (const relPath of filesList) {
        addR47(relPath);
      }
    }
  }

  return extraR47ByFile;
}

function extraR47ByNameSafe(map, key) {
  return map.get(key) || 0;
}

// Recorrer directorio recursivamente
function collectFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== '.git' && entry.name !== 'dist') {
        results.push(...collectFiles(fullPath));
      }
    } else if (entry.isFile()) {
      if (entry.name.endsWith('.css') || entry.name.endsWith('.tsx') || entry.name.endsWith('.ts')) {
        results.push(fullPath);
      }
    }
  }
  return results;
}

// ── Reglas R48, R49, R50 y R51: Candados anti-regresión Bloque 3 (Tanda 5) ──

const R48_VALID_ROLES = new Set([
  'button',
  'option',
  'menuitem',
  'tab',
  'switch',
  'listitem',
  'checkbox',
  'radio',
  'link',
  'gridcell',
  'treeitem',
  'row',
  'menuitemcheckbox',
  'menuitemradio',
  'combobox',
  'slider',
  'spinbutton',
]);

const R48_SOLO_STOP_PROP_RE =
  /^\{\s*\(?[a-zA-Z_]*\)?\s*=>\s*(?:\{\s*)?[a-zA-Z_]+\.stopPropagation\(\)\s*;?(?:\s*\})?\s*\}$/;

function extractR48Roles(initializer, sf) {
  if (!initializer) return [];
  if (ts.isStringLiteral(initializer)) {
    return [initializer.text.trim()];
  }
  if (ts.isJsxExpression(initializer) && initializer.expression) {
    const expr = initializer.expression;
    if (ts.isStringLiteral(expr)) return [expr.text.trim()];
    if (ts.isConditionalExpression(expr)) {
      const a = ts.isStringLiteral(expr.whenTrue) ? expr.whenTrue.text.trim() : '';
      const b = ts.isStringLiteral(expr.whenFalse) ? expr.whenFalse.text.trim() : '';
      return [a, b].filter(Boolean);
    }
  }
  const raw = initializer.getText(sf).replace(/^[\s"'{}]+|[\s"'{}]+$/g, '').trim();
  return raw ? [raw] : [];
}

function checkR48Tsx(filePath, normRel, content) {
  if (normRel.includes('.test.') || normRel.includes('.spec.') || !content.includes('onClick')) {
    return 0;
  }
  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let count = 0;

  const visit = (node, insideKeyboardListbox = false) => {
    let nextInsideKeyboardListbox = insideKeyboardListbox;

    if (ts.isJsxElement(node)) {
      const attrs = {};
      for (const prop of node.openingElement.attributes.properties) {
        if (ts.isJsxAttribute(prop)) {
          attrs[prop.name.getText(sf)] = prop.initializer;
        }
      }
      const roles = extractR48Roles(attrs.role, sf);
      if (roles.includes('listbox') && Boolean(attrs.onKeyDown)) {
        nextInsideKeyboardListbox = true;
      }
    }

    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(sf);
      if (tag === 'div' || tag === 'span' || tag === 'li') {
        const attrs = {};
        for (const prop of node.attributes.properties) {
          if (ts.isJsxAttribute(prop)) {
            attrs[prop.name.getText(sf)] = prop.initializer ? prop.initializer.getText(sf) : 'true';
          }
        }
        const rawRoleInit = node.attributes.properties.find(
          (p) => ts.isJsxAttribute(p) && p.name.getText(sf) === 'role',
        );
        if (attrs.onClick) {
          const rawClick = attrs.onClick.replace(/\s+/g, ' ').trim();
          const roles = rawRoleInit && ts.isJsxAttribute(rawRoleInit)
            ? extractR48Roles(rawRoleInit.initializer, sf)
            : [];
          const isStopPropOnly = R48_SOLO_STOP_PROP_RE.test(rawClick);
          const isPresentationOrDialog =
            roles.length > 0 && roles.every((r) => r === 'presentation' || r === 'dialog');

          if (!isStopPropOnly && !isPresentationOrDialog) {
            const hasValidRole =
              roles.length > 0 &&
              roles.every((r) => R48_VALID_ROLES.has(r) || r === 'presentation' || r === 'dialog');
            const hasTabIndex = Boolean(attrs.tabIndex);
            const hasKeyDown = Boolean(attrs.onKeyDown);
            // Patrón WAI-ARIA listbox con aria-activedescendant: el teclado vive en el listbox padre
            const isAriaListboxOption =
              insideKeyboardListbox &&
              roles.length === 1 &&
              roles[0] === 'option' &&
              hasTabIndex;

            if (!hasValidRole || !hasTabIndex || (!hasKeyDown && !isAriaListboxOption)) {
              count++;
            }
          }
        }
      }
    }
    ts.forEachChild(node, (ch) => visit(ch, nextInsideKeyboardListbox));
  };

  visit(sf, false);
  return count;
}

function checkR49Tsx(filePath, normRel, content) {
  if (
    normRel.includes('.test.') ||
    normRel.includes('.spec.') ||
    normRel.endsWith('DateInput.tsx') ||
    normRel.endsWith('TimeInput.tsx')
  ) {
    return 0;
  }
  if (!content.includes('footer') && !content.includes('Footer')) {
    return 0;
  }

  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let count = 0;

  const extractExclusiveGuardKey = (jsxChild) => {
    if (!ts.isJsxExpression(jsxChild) || !jsxChild.expression) return null;
    const expr = jsxChild.expression;
    if (!ts.isBinaryExpression(expr) || expr.operatorToken.kind !== ts.SyntaxKind.AmpersandAmpersandToken) {
      return null;
    }
    let cond = expr.left;
    while (ts.isParenthesizedExpression(cond)) cond = cond.expression;
    if (ts.isBinaryExpression(cond) && cond.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken) {
      const lhs = cond.left.getText(sf);
      const rhs = cond.right.getText(sf);
      if (ts.isLiteralExpression(cond.right) || ts.isStringLiteral(cond.right) || ts.isNumericLiteral(cond.right)) {
        return { key: lhs, val: rhs };
      }
    }
    return null;
  };

  const sumChildrenResults = (children) => {
    let hasModalFooter = false;
    let externalButtons = 0;
    const exclusiveGroups = new Map();

    for (const ch of children) {
      const r = inspectSubtree(ch);
      if (r.hasModalFooter) hasModalFooter = true;
      const guard = extractExclusiveGuardKey(ch);
      if (guard) {
        const prev = exclusiveGroups.get(guard.key) || 0;
        exclusiveGroups.set(guard.key, Math.max(prev, r.externalButtons));
      } else {
        externalButtons += r.externalButtons;
      }
    }
    for (const maxBranch of exclusiveGroups.values()) {
      externalButtons += maxBranch;
    }
    return { hasModalFooter, externalButtons };
  };

  const inspectSubtree = (node) => {
    if (!node) return { hasModalFooter: false, externalButtons: 0 };

    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const open = ts.isJsxElement(node) ? node.openingElement : node;
      const tag = open.tagName.getText(sf);
      if (tag === 'ModalFooter') {
        return { hasModalFooter: true, externalButtons: 0 };
      }
      if (tag === 'Button' || tag === 'button') {
        return { hasModalFooter: false, externalButtons: 1 };
      }
      if (ts.isJsxElement(node)) {
        return sumChildrenResults(node.children);
      }
      return { hasModalFooter: false, externalButtons: 0 };
    }

    if (ts.isJsxFragment(node)) {
      return sumChildrenResults(node.children);
    }

    if (ts.isJsxExpression(node)) {
      return inspectSubtree(node.expression);
    }

    if (ts.isParenthesizedExpression(node)) {
      return inspectSubtree(node.expression);
    }

    if (ts.isConditionalExpression(node)) {
      const a = inspectSubtree(node.whenTrue);
      const b = inspectSubtree(node.whenFalse);
      return {
        hasModalFooter: a.hasModalFooter || b.hasModalFooter,
        externalButtons: Math.max(a.externalButtons, b.externalButtons),
      };
    }

    if (ts.isBinaryExpression(node)) {
      const op = node.operatorToken.kind;
      if (op === ts.SyntaxKind.AmpersandAmpersandToken) {
        return inspectSubtree(node.right);
      }
      if (op === ts.SyntaxKind.BarBarToken || op === ts.SyntaxKind.QuestionQuestionToken) {
        const a = inspectSubtree(node.left);
        const b = inspectSubtree(node.right);
        return {
          hasModalFooter: a.hasModalFooter || b.hasModalFooter,
          externalButtons: Math.max(a.externalButtons, b.externalButtons),
        };
      }
    }

    let hasModalFooter = false;
    let externalButtons = 0;
    ts.forEachChild(node, (ch) => {
      const r = inspectSubtree(ch);
      if (r.hasModalFooter) hasModalFooter = true;
      externalButtons += r.externalButtons;
    });
    return { hasModalFooter, externalButtons };
  };

  const visit = (node, insideCheckedFooter = false) => {
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const open = ts.isJsxElement(node) ? node.openingElement : node;
      const tag = open.tagName.getText(sf);

      if (tag === 'Modal') {
        for (const attr of open.attributes.properties) {
          if (ts.isJsxAttribute(attr) && attr.name.getText(sf) === 'footer' && attr.initializer) {
            const res = inspectSubtree(attr.initializer);
            if ((res.hasModalFooter && res.externalButtons > 0) || (!res.hasModalFooter && res.externalButtons > 2)) {
              count++;
            }
          }
        }
      }

      if (!insideCheckedFooter && ts.isJsxElement(node)) {
        let clsText = '';
        for (const attr of open.attributes.properties) {
          if (ts.isJsxAttribute(attr) && attr.name.getText(sf) === 'className' && attr.initializer) {
            clsText = attr.initializer.getText(sf);
          }
        }
        if (/\bformFooter\b|modalStyles\.footer\b/.test(clsText)) {
          const res = inspectSubtree(node);
          if ((res.hasModalFooter && res.externalButtons > 0) || (!res.hasModalFooter && res.externalButtons > 2)) {
            count++;
          }
          // No volver a inspeccionar wrappers anidados del mismo pie
          return;
        }
      }
    }
    ts.forEachChild(node, (ch) => visit(ch, insideCheckedFooter));
  };

  visit(sf, false);
  return count;
}

const R50_BASE_SELECTOR_RE =
  /\.(?:catBtn|catCard|catCardSelected|catCardExpanded|subcatChip|subcatChipActive|presetPill)\b/;
const R50_DESGLOSE_SELECTOR_RE = /\.(?:catRow|subcatRow|donutLegendItem)\b/;

function checkR50Css(normRel, cleanContent) {
  let count = 0;
  const isDesglose = normRel.endsWith('DesgloseCategoriasCard.module.css');
  const blocks = parseCssBlocks(cleanContent);

  for (const b of blocks) {
    if (b.selector.startsWith('@') || b.body.includes('{')) continue;
    const matchesTarget =
      R50_BASE_SELECTOR_RE.test(b.selector) ||
      (isDesglose && R50_DESGLOSE_SELECTOR_RE.test(b.selector));
    if (!matchesTarget) continue;

    const decls = b.body.split(';');
    for (const rawDecl of decls) {
      const decl = rawDecl.trim();
      if (!decl) continue;
      const colonIdx = decl.indexOf(':');
      if (colonIdx === -1) continue;
      const prop = decl.substring(0, colonIdx).trim().toLowerCase();
      const val = decl
        .substring(colonIdx + 1)
        .replace(/!important/gi, '')
        .trim()
        .toLowerCase();

      if (prop === 'border') {
        if (!/^(?:none|0|0px|0\s+none)$/.test(val)) {
          count++;
        }
      } else if (prop === 'border-color') {
        if (val !== 'transparent') {
          count++;
        }
      }
    }
  }
  return count;
}

function checkR51Css(normRel, cleanContent) {
  let count = 0;

  if (normRel.endsWith('components/ui/Modal/Modal.module.css')) {
    const blocks = parseCssBlocks(cleanContent);
    for (const b of blocks) {
      if (b.selector.startsWith('@') || b.body.includes('{')) continue;
      if (/\.(?:footer|footerActions|footerSecondary|footerPrimary|footerPrimaryOnly)\b/.test(b.selector)) {
        if (/border-radius\s*:\s*var\(\s*--control-radius\s*\)/i.test(b.body)) {
          count++;
        }
      }
    }
  }

  if (normRel.endsWith('components/ui/Button/Button.module.css')) {
    const matches = cleanContent.match(/\.(?:hasLeftIcon|hasRightIcon)\b/g);
    if (matches) {
      count += matches.length;
    }
  }

  return count;
}

function checkR51Tsx(filePath, normRel, content) {
  if (normRel.includes('.test.') || normRel.includes('.spec.') || !content.includes('rounded')) {
    return 0;
  }
  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let count = 0;

  const visit = (node) => {
    if (ts.isJsxAttribute(node) && node.name.getText(sf) === 'shape' && node.initializer) {
      if (ts.isStringLiteral(node.initializer) && node.initializer.text === 'rounded') {
        count++;
      } else if (
        ts.isJsxExpression(node.initializer) &&
        node.initializer.expression &&
        ts.isStringLiteral(node.initializer.expression) &&
        node.initializer.expression.text === 'rounded'
      ) {
        count++;
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(sf);
  return count;
}

// ── Reglas R52–R57: Blindaje automático final del Bloque 4 (Tanda 5) ──

function createEmptyViolations() {
  const out = {};
  for (const rule of Object.keys(RULE_DEFS)) {
    out[rule] = 0;
  }
  return out;
}

function isLucideReactSpecifier(spec) {
  return spec === 'lucide-react' || spec.startsWith('lucide-react/');
}

// R52: Prohibición total de imports, re-exports, require o import() de lucide-react en .ts/.tsx
export function checkR52LucideReact(filePath, normRel, content) {
  if (!content.includes('lucide-react')) return 0;
  const kind = filePath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, kind);
  let count = 0;

  const visit = (node) => {
    if (ts.isImportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      if (isLucideReactSpecifier(node.moduleSpecifier.text)) {
        count++;
      }
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      if (isLucideReactSpecifier(node.moduleSpecifier.text)) {
        count++;
      }
    } else if (ts.isCallExpression(node) && node.arguments.length > 0) {
      const firstArg = node.arguments[0];
      const isRequire = ts.isIdentifier(node.expression) && node.expression.text === 'require';
      const isDynamicImport = node.expression.kind === ts.SyntaxKind.ImportKeyword;
      if ((isRequire || isDynamicImport) && ts.isStringLiteral(firstArg) && isLucideReactSpecifier(firstArg.text)) {
        count++;
      }
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteral(node.argument.literal)) {
      if (isLucideReactSpecifier(node.argument.literal.text)) {
        count++;
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(sf);
  return count;
}

// R53: Prohibición de manipular document.body.style.overflow fuera de src/utils/bodyScrollLock.ts (y tests)
export function checkR53BodyScrollOverflow(filePath, normRel, content) {
  const norm = normRel.replace(/\\/g, '/');
  if (
    norm.includes('.test.') ||
    norm.includes('.spec.') ||
    norm === 'utils/bodyScrollLock.ts' ||
    norm.endsWith('/utils/bodyScrollLock.ts')
  ) {
    return 0;
  }
  if (!content.includes('overflow') || !content.includes('body')) return 0;

  const kind = filePath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, kind);
  let count = 0;

  const isDocumentBodyStyle = (expr) => {
    if (!expr || !ts.isPropertyAccessExpression(expr)) return false;
    if (expr.name.text !== 'style') return false;
    const bodyExpr = expr.expression;
    if (!ts.isPropertyAccessExpression(bodyExpr) || bodyExpr.name.text !== 'body') return false;
    const docExpr = bodyExpr.expression;
    return ts.isIdentifier(docExpr) && docExpr.text === 'document';
  };

  const visit = (node) => {
    if (ts.isPropertyAccessExpression(node) && node.name.text === 'overflow') {
      if (isDocumentBodyStyle(node.expression)) {
        count++;
      }
    } else if (
      ts.isElementAccessExpression(node) &&
      node.argumentExpression &&
      ts.isStringLiteral(node.argumentExpression) &&
      node.argumentExpression.text === 'overflow'
    ) {
      if (isDocumentBodyStyle(node.expression)) {
        count++;
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(sf);
  return count;
}

// R54 (parte CSS): Prohibido z-index numérico literal en bloques CSS con position: fixed (exige var(--z-*))
export function checkR54FixedZIndexCss(normRel, content) {
  let count = 0;
  const blocks = parseRawCssBlocks(content);
  const standardKeywords = new Set(['auto', 'inherit', 'initial', 'unset']);

  for (const b of blocks) {
    const body = b.cleanBody;
    const isFixed = /(?:^|[;\s])position\s*:\s*fixed(?=[;\s!}]|$)/i.test(body);
    if (!isFixed) continue;

    const decls = body.split(';');
    for (const rawDecl of decls) {
      const decl = rawDecl.trim();
      if (!decl) continue;
      const colonIdx = decl.indexOf(':');
      if (colonIdx === -1) continue;
      const prop = decl.substring(0, colonIdx).trim().toLowerCase();
      if (prop !== 'z-index') continue;

      const cleanVal = decl.substring(colonIdx + 1).replace(/!important/gi, '').trim();
      const isVarZ = /^var\(\s*--z-[a-z0-9-]+\s*\)$/i.test(cleanVal);
      if (!isVarZ && !standardKeywords.has(cleanVal.toLowerCase())) {
        count++;
      }
    }
  }

  return count;
}

// R54 (parte TSX): Prohibido zIndex numérico literal >= 10 en estilos inline o atributos JSX
export function checkR54InlineZIndexTsx(filePath, normRel, content) {
  const norm = normRel.replace(/\\/g, '/');
  if (norm.includes('.test.') || norm.includes('.spec.')) return 0;
  if (!content.includes('zIndex')) return 0;

  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let count = 0;

  const isHighNumericZIndex = (node) => {
    if (!node) return false;
    if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) {
      return isHighNumericZIndex(node.expression);
    }
    if (ts.isJsxExpression(node)) {
      return isHighNumericZIndex(node.expression);
    }
    if (ts.isNumericLiteral(node)) {
      const n = Number(node.text);
      return Number.isFinite(n) && n >= 10;
    }
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      const trimmed = node.text.trim();
      if (/^var\(\s*--z-[a-z0-9-]+\s*\)$/i.test(trimmed)) return false;
      if (/^\d+$/.test(trimmed)) {
        return Number(trimmed) >= 10;
      }
      return false;
    }
    if (ts.isConditionalExpression(node)) {
      return isHighNumericZIndex(node.whenTrue) || isHighNumericZIndex(node.whenFalse);
    }
    return false;
  };

  const visit = (node) => {
    if (ts.isJsxAttribute(node) && node.name && node.name.getText(sf) === 'zIndex' && node.initializer) {
      if (isHighNumericZIndex(node.initializer)) {
        count++;
      }
    } else if (ts.isPropertyAssignment(node)) {
      const propName = node.name.getText(sf).replace(/^['"]|['"]$/g, '');
      if (propName === 'zIndex' && isHighNumericZIndex(node.initializer)) {
        count++;
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(sf);
  return count;
}

// R55: Prohibido justify-content: center sin safe dentro de bloques CSS scrolleables (overflow-y/overflow: auto|scroll)
export function checkR55ScrollableSafeCenterCss(normRel, content) {
  let count = 0;
  const blocks = parseRawCssBlocks(content);

  for (const b of blocks) {
    const body = b.cleanBody;
    const hasVerticalScroll =
      /(?:^|[;\s])overflow-y\s*:\s*(?:auto|scroll)(?=[;\s!}]|$)/i.test(body) ||
      /(?:^|[;\s])overflow\s*:\s*(?:(?:hidden|clip|visible|auto|scroll)\s+)?(?:auto|scroll)(?=[;\s!}]|$)/i.test(body);
    if (!hasVerticalScroll) continue;

    const hasUnsafeCenter = /(?:^|[;\s])justify-content\s*:\s*center(?=[;\s!}]|$)/i.test(body);
    if (hasUnsafeCenter) {
      count++;
    }
  }

  return count;
}

// R56: Prohibido overflow / overflowX / overflowY inline en style={{ ... }} de TSX
export function checkR56InlineOverflowTsx(filePath, normRel, content) {
  const norm = normRel.replace(/\\/g, '/');
  if (
    norm.includes('.test.') ||
    norm.includes('.spec.') ||
    norm.endsWith('BalanceCard.tsx') ||
    norm.endsWith('SegmentedControl.tsx')
  ) {
    return 0;
  }
  if (!/overflow(?:X|Y)?/.test(content)) return 0;

  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let count = 0;
  const forbiddenProps = new Set(['overflow', 'overflowX', 'overflowY']);

  const inspectStyleExpr = (expr) => {
    if (!expr) return;
    if (ts.isParenthesizedExpression(expr) || ts.isAsExpression(expr) || ts.isSatisfiesExpression(expr)) {
      inspectStyleExpr(expr.expression);
      return;
    }
    if (ts.isConditionalExpression(expr)) {
      inspectStyleExpr(expr.whenTrue);
      inspectStyleExpr(expr.whenFalse);
      return;
    }
    if (ts.isObjectLiteralExpression(expr)) {
      for (const prop of expr.properties) {
        if (ts.isPropertyAssignment(prop)) {
          const name = prop.name.getText(sf).replace(/^['"]|['"]$/g, '');
          if (forbiddenProps.has(name)) {
            count++;
          }
        } else if (ts.isShorthandPropertyAssignment(prop)) {
          if (forbiddenProps.has(prop.name.text)) {
            count++;
          }
        } else if (ts.isSpreadAssignment(prop)) {
          inspectStyleExpr(prop.expression);
        }
      }
    }
  };

  const visit = (node) => {
    if (
      ts.isJsxAttribute(node) &&
      node.name &&
      node.name.getText(sf) === 'style' &&
      node.initializer &&
      ts.isJsxExpression(node.initializer) &&
      node.initializer.expression
    ) {
      inspectStyleExpr(node.initializer.expression);
    }
    ts.forEachChild(node, visit);
  };

  visit(sf);
  return count;
}

// R57: Exigir overflow="visible" (o overflow={'visible'}) en todo <svg> inline en TSX
export function checkR57InlineSvgOverflowTsx(filePath, normRel, content) {
  const norm = normRel.replace(/\\/g, '/');
  if (
    norm.includes('.test.') ||
    norm.includes('.spec.') ||
    norm.endsWith('BalanceCard.tsx') ||
    norm.endsWith('SegmentedControl.tsx')
  ) {
    return 0;
  }
  if (!content.includes('<svg')) return 0;

  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let count = 0;

  const isVisibleOverflowAttr = (attr) => {
    if (!attr.initializer) return false;
    if (ts.isStringLiteral(attr.initializer)) {
      return attr.initializer.text.trim() === 'visible';
    }
    if (ts.isJsxExpression(attr.initializer) && attr.initializer.expression) {
      const expr = attr.initializer.expression;
      if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) {
        return expr.text.trim() === 'visible';
      }
    }
    return false;
  };

  const visit = (node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      if (node.tagName.getText(sf) === 'svg') {
        let hasOverflowVisible = false;
        for (const attr of node.attributes.properties) {
          if (ts.isJsxAttribute(attr) && attr.name && attr.name.getText(sf) === 'overflow') {
            if (isVisibleOverflowAttr(attr)) {
              hasOverflowVisible = true;
              break;
            }
          }
        }
        if (!hasOverflowVisible) {
          count++;
        }
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(sf);
  return count;
}

// Analizar archivo TS puro (.ts)
export function auditTsFile(filePath, relPath, content) {
  const violations = createEmptyViolations();
  const normRel = relPath.replace(/\\/g, '/');
  violations.R52 += checkR52LucideReact(filePath, normRel, content);
  violations.R53 += checkR53BodyScrollOverflow(filePath, normRel, content);
  return violations;
}

// Función principal
export function runAudit(options = {}) {
  cssFileCache.clear();
  const rootDir = options.root ? path.resolve(options.root) : path.join(REPO_ROOT, 'src');
  const baselinePath = options.baseline
    ? path.resolve(options.baseline)
    : (options.root
        ? path.join(rootDir, 'design-rules-baseline.json')
        : path.join(REPO_ROOT, 'scripts', 'design-rules-baseline.json'));

  const files = collectFiles(rootDir);
  const auditResults = {};
  const totalViolations = {};
  for (const rule of Object.keys(RULE_DEFS)) {
    totalViolations[rule] = 0;
  }

  const cssFilesForR47 = [];

  for (const file of files) {
    const relPath = path.relative(rootDir, file).replace(/\\/g, '/');
    let content;
    try {
      content = fs.readFileSync(file, 'utf-8');
    } catch {
      continue;
    }

    let fileViolations;
    if (file.endsWith('.css')) {
      cssFilesForR47.push({ relPath, content });
      fileViolations = auditCssFile(file, relPath, content);
    } else if (file.endsWith('.tsx')) {
      fileViolations = auditTsxFile(file, relPath, content);
    } else if (file.endsWith('.ts')) {
      fileViolations = auditTsFile(file, relPath, content);
    } else {
      continue;
    }

    let hasAnyViolation = false;
    for (const [rule, count] of Object.entries(fileViolations)) {
      if (count > 0) {
        hasAnyViolation = true;
        totalViolations[rule] += count;
      }
    }

    if (hasAnyViolation) {
      auditResults[relPath] = fileViolations;
    }
  }

  // R47 global: @keyframes duplicados entre archivos y @keyframes muertos/huérfanos
  const extraR47 = auditR47CrossFileKeyframes(rootDir, cssFilesForR47);
  for (const [relPath, count] of extraR47.entries()) {
    if (count <= 0) continue;
    if (!auditResults[relPath]) {
      const zeroed = {};
      for (const rule of Object.keys(RULE_DEFS)) zeroed[rule] = 0;
      auditResults[relPath] = zeroed;
    }
    auditResults[relPath].R47 = (auditResults[relPath].R47 || 0) + count;
    totalViolations.R47 += count;
  }

  return {
    rootDir,
    baselinePath,
    filesCount: files.length,
    totalViolations,
    auditResults,
  };
}

// CLI Execution
function cli() {
  const args = process.argv.slice(2);
  const updateBaseline = args.includes('--update-baseline');
  const showReport = args.includes('--report');

  let customRoot = null;
  const rootIdx = args.indexOf('--root');
  if (rootIdx !== -1 && args[rootIdx + 1]) {
    customRoot = args[rootIdx + 1];
  }

  let customBaseline = null;
  const baseIdx = args.indexOf('--baseline');
  if (baseIdx !== -1 && args[baseIdx + 1]) {
    customBaseline = args[baseIdx + 1];
  }

  const { rootDir, baselinePath, filesCount, totalViolations, auditResults } = runAudit({
    root: customRoot,
    baseline: customBaseline,
  });

  console.log('='.repeat(80));
  console.log('🛡️  AUDITORÍA DE REGLAS DE DISEÑO UNIFICADO — ARGENTUM');
  console.log('='.repeat(80));
  console.log(`Raíz escaneada: ${rootDir}`);
  console.log(`Archivos analizados (.css, .ts, .tsx): ${filesCount}`);
  console.log('-'.repeat(80));

  // Imprimir conteos totales
  console.log('CONTEOS TOTALES POR REGLA:');
  for (const [rule, count] of Object.entries(totalViolations)) {
    console.log(`  ${rule}: ${String(count).padStart(5, ' ')} | ${RULE_DEFS[rule]}`);
  }
  console.log('-'.repeat(80));

  if (showReport) {
    console.log('TOP ARCHIVOS POR REGLA:');
    for (const [rule, def] of Object.entries(RULE_DEFS)) {
      const topFiles = Object.entries(auditResults)
        .filter(([, v]) => (v[rule] || 0) > 0)
        .map(([f, v]) => ({ file: f, count: v[rule] }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      if (topFiles.length > 0) {
        console.log(`\n  [${rule}] ${def} (Total: ${totalViolations[rule]}):`);
        for (const item of topFiles) {
          console.log(`    - ${item.file}: ${item.count}`);
        }
      }
    }
    console.log('-'.repeat(80));
  }

  // Manejo de Línea Base
  const baselineExists = fs.existsSync(baselinePath);

  if (updateBaseline) {
    if (!baselineExists) {
      // Escribir primera línea base
      const baselineData = {
        totalViolations,
        files: auditResults,
      };
      fs.writeFileSync(baselinePath, JSON.stringify(baselineData, null, 2), 'utf-8');
      console.log(`✅ Línea base creada exitosamente en: ${baselinePath}`);
      process.exit(0);
    } else {
      // Cargar línea base previa y verificar que NO haya aumentos
      let oldBaseline;
      try {
        oldBaseline = JSON.parse(fs.readFileSync(baselinePath, 'utf-8'));
      } catch (err) {
        console.error(`❌ Error al leer línea base previa: ${err.message}`);
        process.exit(1);
      }

      const regressions = [];
      for (const [file, violations] of Object.entries(auditResults)) {
        const oldFileViolations = oldBaseline.files?.[file] || {};
        for (const [rule, count] of Object.entries(violations)) {
          // Solo controlar aumentos para reglas existentes en la línea base previa (R01 a R14)
          // Las reglas nuevas que se agregan en este paso se inicializan en la línea base
          const isNewRule = oldBaseline.totalViolations?.[rule] === undefined;
          if (isNewRule) continue;

          const oldCount = oldFileViolations[rule] || 0;

          // R10 se controla por archivo (ningún archivo fuera de la lista cerrada puede introducir !important)
          if (rule === 'R10' && count > 0 && !customRoot && !R10_ARCHIVOS_PERMITIDOS.has(file)) {
            regressions.push({
              file,
              rule,
              oldCount: 0,
              newCount: count,
              diff: count,
            });
            continue;
          }

          if (count > oldCount) {
            regressions.push({
              file,
              rule,
              oldCount,
              newCount: count,
              diff: count - oldCount,
            });
          }
        }
      }

      if (totalViolations.R10 > (oldBaseline.totalViolations?.R10 ?? 828)) {
        regressions.push({
          file: 'TOTAL_REPOSITORIO',
          rule: 'R10',
          oldCount: oldBaseline.totalViolations?.R10 ?? 828,
          newCount: totalViolations.R10,
          diff: totalViolations.R10 - (oldBaseline.totalViolations?.R10 ?? 828),
        });
      }

      if (regressions.length > 0) {
        console.error('❌ NO SE PUEDE ACTUALIZAR LA LÍNEA BASE: Se detectaron aumentos/regresiones:');
        for (const r of regressions) {
          console.error(`  - ${r.file} [${r.rule}]: subió de ${r.oldCount} a ${r.newCount} (+${r.diff})`);
        }
        process.exit(1);
      }

      // No hay aumentos: se puede actualizar la línea base (bajada o mantenimiento)
      const baselineData = {
        totalViolations,
        files: auditResults,
      };
      fs.writeFileSync(baselinePath, JSON.stringify(baselineData, null, 2), 'utf-8');
      console.log(`✅ Línea base actualizada exitosamente (sin aumentos) en: ${baselinePath}`);
      process.exit(0);
    }
  }

  // Verificación contra línea base (modo normal)
  if (!baselineExists) {
    // Si no hay línea base, la base es 0 para todo
    const hasAny = Object.values(totalViolations).some((c) => c > 0);
    if (hasAny) {
      console.error(`❌ Fallo: no existe línea base en ${baselinePath} y se encontraron infracciones sobre base 0.`);
      process.exit(1);
    } else {
      console.log('✅ Cero infracciones encontradas (base 0).');
      process.exit(0);
    }
  }

  // Existe línea base: comparar
  let baseline;
  try {
    baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf-8'));
  } catch (err) {
    console.error(`❌ Error al leer ${baselinePath}: ${err.message}`);
    process.exit(1);
  }

  const regressions = [];
  for (const [file, violations] of Object.entries(auditResults)) {
    const baseViolations = baseline.files?.[file] || {};
    for (const [rule, count] of Object.entries(violations)) {
      // R10 se controla por archivo además del tope global: prohibido !important fuera de los archivos permitidos
      if (rule === 'R10' && count > 0 && !customRoot && !R10_ARCHIVOS_PERMITIDOS.has(file)) {
        regressions.push({
          file,
          rule,
          baseCount: 0,
          count,
          diff: count,
        });
        continue;
      }
      const baseCount = baseViolations[rule] || 0;
      if (count > baseCount) {
        regressions.push({
          file,
          rule,
          baseCount,
          count,
          diff: count - baseCount,
        });
      }
    }
  }

  if (totalViolations.R10 > (baseline.totalViolations?.R10 ?? 828)) {
    regressions.push({
      file: 'TOTAL_REPOSITORIO',
      rule: 'R10',
      baseCount: baseline.totalViolations?.R10 ?? 828,
      count: totalViolations.R10,
      diff: totalViolations.R10 - (baseline.totalViolations?.R10 ?? 828),
    });
  }

  if (regressions.length > 0) {
    console.error(`❌ REGRESIÓN DE REGLAS DE DISEÑO: ${regressions.length} superación(es) detectada(s):`);
    for (const r of regressions) {
      console.error(`  - ${r.file} [${r.rule}]: ${r.count} (línea base permitida: ${r.baseCount}, aumento: +${r.diff})`);
    }
    process.exit(1);
  }

  console.log('✅ Auditoría superada: ningún archivo supera su límite de línea base.');
  process.exit(0);
}

// Ejecutar si es llamado directamente por Node
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  cli();
}
