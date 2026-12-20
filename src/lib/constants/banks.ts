// ─── Catálogo de bancos / billeteras de Argentina ────────────────────────────
// Fuente única de verdad para colores bancarios, acentos Light/Dark y gradientes de efectivo.

export interface BankAccent {
  /** Color de acento accesible (>= 4.5:1 sobre superficies claras) */
  light: string
  /** Color de acento accesible (>= 4.5:1 sobre superficies oscuras "Tinta Nocturna y Plata") */
  dark: string
}

export interface BankDefinition {
  id: string
  nombre: string
  tipo: 'billetera_virtual' | 'banco_digital' | 'banco_tradicional' | 'plataforma_inversion' | 'efectivo'
  colorPrimario: string
  colorTexto: 'white' | '#111'
  /** Color de acento para iniciales/íconos sobre superficies claras (WCAG AA) */
  colorAcento: string
  /** Color de acento para iniciales/íconos sobre superficies oscuras (WCAG AA) */
  colorAcentoDark: string
  /** Nombre del archivo dentro de src/assets/banks/ */
  logoPath: string
  /** Gradiente CSS para la card principal (opcional) */
  gradiente?: string
}

/** Gradientes canónicos para billeteras en efectivo por moneda (única fuente de verdad). */
export const EFECTIVO_BG: Record<'ARS' | 'USD', string> = {
  ARS: 'linear-gradient(135deg, #1A3D28 0%, #0D2A1A 100%)',
  USD: 'linear-gradient(135deg, #0C3D48 0%, #051E26 100%)',
}

/** Gradiente por defecto para billeteras sin entidad bancaria conocida. */
export const DEFAULT_WALLET_BG = 'linear-gradient(135deg, #0D2045 0%, #061228 100%)'

/** Fallback seguro de acento cuando una entidad no está catalogada. */
export const DEFAULT_BANK_ACCENT: BankAccent = {
  light: '#0D2045',
  dark: '#7AA8F8',
}

export const BANKS: BankDefinition[] = [
  // ── Billeteras virtuales ───────────────────────────────────────────────────
  {
    id: 'mercadopago',
    nombre: 'Mercado Pago',
    tipo: 'billetera_virtual',
    colorPrimario: '#009EE3',
    colorTexto: 'white',
    colorAcento: '#006896',
    colorAcentoDark: '#38BDF8',
    logoPath: 'mercadopago.svg',
  },
  {
    id: 'uala',
    nombre: 'Ualá',
    tipo: 'billetera_virtual',
    colorPrimario: '#FFFFFF',
    colorTexto: '#111',
    colorAcento: '#5C2D91',
    colorAcentoDark: '#C084FC',
    logoPath: 'uala.svg',
  },
  {
    id: 'naranjax',
    nombre: 'Naranja X',
    tipo: 'billetera_virtual',
    colorPrimario: '#FF6200',
    colorTexto: 'white',
    colorAcento: '#B84300',
    colorAcentoDark: '#FF8C3B',
    logoPath: 'naranjax.svg',
  },
  {
    id: 'personalpay',
    nombre: 'Personal Pay',
    tipo: 'billetera_virtual',
    colorPrimario: '#6A0DAD',
    colorTexto: 'white',
    colorAcento: '#6A0DAD',
    colorAcentoDark: '#C084FC',
    logoPath: 'personalpay.svg',
  },
  {
    id: 'prex',
    nombre: 'Prex',
    tipo: 'billetera_virtual',
    colorPrimario: '#A200FF',
    colorTexto: 'white',
    colorAcento: '#7E00C9',
    colorAcentoDark: '#D08BFF',
    logoPath: 'prex.svg',
  },
  {
    id: 'paypal',
    nombre: 'PayPal',
    tipo: 'billetera_virtual',
    colorPrimario: '#003087',
    colorTexto: 'white',
    colorAcento: '#003087',
    colorAcentoDark: '#60A5FA',
    logoPath: 'paypal.svg',
  },
  {
    id: 'cocos',
    nombre: 'Cocos',
    tipo: 'billetera_virtual',
    colorPrimario: '#14D883',
    colorTexto: '#111',
    colorAcento: '#04724D',
    colorAcentoDark: '#34D399',
    logoPath: 'cocos.png',
    gradiente: 'linear-gradient(135deg, #14D883 0%, #0CB068 100%)',
  },
  {
    id: 'arq',
    nombre: 'ARQ',
    tipo: 'billetera_virtual',
    colorPrimario: '#18181B',
    colorTexto: 'white',
    colorAcento: '#18181B',
    colorAcentoDark: '#E4E4E7',
    logoPath: 'arq.png',
    gradiente: 'linear-gradient(135deg, #27272A 0%, #09090B 100%)',
  },
  {
    id: 'astropay',
    nombre: 'Astropay',
    tipo: 'billetera_virtual',
    colorPrimario: '#FF2D55',
    colorTexto: 'white',
    colorAcento: '#C41638',
    colorAcentoDark: '#FF6B86',
    logoPath: 'astropay.png',
    gradiente: 'linear-gradient(135deg, #FF2D55 0%, #C41638 100%)',
  },

  // ── Bancos digitales ───────────────────────────────────────────────────────
  {
    id: 'brubank',
    nombre: 'Brubank',
    tipo: 'banco_digital',
    colorPrimario: '#6A0DAD',
    colorTexto: 'white',
    colorAcento: '#6A0DAD',
    colorAcentoDark: '#C084FC',
    logoPath: 'brubank.svg',
  },
  {
    id: 'lemon',
    nombre: 'Lemon',
    tipo: 'banco_digital',
    colorPrimario: '#C6F135',
    colorTexto: '#111',
    colorAcento: '#4B6E00',
    colorAcentoDark: '#C6F135',
    logoPath: 'lemon.svg',
  },
  {
    id: 'cuentadni',
    nombre: 'Cuenta DNI',
    tipo: 'banco_digital',
    colorPrimario: '#00C9B1',
    colorTexto: 'white',
    colorAcento: '#007567',
    colorAcentoDark: '#2DD4BF',
    logoPath: 'cuantadni.svg',   // nombre real en assets
  },

  // ── Bancos tradicionales ───────────────────────────────────────────────────
  {
    id: 'galicia',
    nombre: 'Galicia',
    tipo: 'banco_tradicional',
    colorPrimario: '#FF8C00',
    colorTexto: 'white',
    colorAcento: '#A64400',
    colorAcentoDark: '#FFA333',
    logoPath: 'galicia.png',
    gradiente: 'linear-gradient(135deg, #FF8C00 0%, #FF6B00 100%)',
  },
  {
    id: 'santander',
    nombre: 'Santander',
    tipo: 'banco_tradicional',
    colorPrimario: '#EC0000',
    colorTexto: 'white',
    colorAcento: '#C40000',
    colorAcentoDark: '#F87171',
    logoPath: 'santander.svg',
    gradiente: 'linear-gradient(135deg, #EC0000 0%, #B00000 100%)',
  },
  {
    id: 'bbva',
    nombre: 'BBVA',
    tipo: 'banco_tradicional',
    colorPrimario: '#004481',
    colorTexto: 'white',
    colorAcento: '#004481',
    colorAcentoDark: '#60A5FA',
    logoPath: 'bbva.svg',
    gradiente: 'linear-gradient(135deg, #004481 0%, #002D5C 100%)',
  },
  {
    id: 'macro',
    nombre: 'Macro',
    tipo: 'banco_tradicional',
    colorPrimario: '#0066CC',
    colorTexto: 'white',
    colorAcento: '#0052A3',
    colorAcentoDark: '#60A5FA',
    logoPath: 'macro.svg',
    gradiente: 'linear-gradient(135deg, #0066CC 0%, #004C99 100%)',
  },
  {
    id: 'nacion',
    nombre: 'Banco Nación',
    tipo: 'banco_tradicional',
    colorPrimario: '#4682B4',
    colorTexto: 'white',
    colorAcento: '#1E5C8B',
    colorAcentoDark: '#7DB8E8',
    logoPath: 'nacion.png',
    gradiente: 'linear-gradient(135deg, #4682B4 0%, #315F86 100%)',
  },
  {
    id: 'provincia',
    nombre: 'Banco Provincia',
    tipo: 'banco_tradicional',
    colorPrimario: '#004B9D',
    colorTexto: 'white',
    colorAcento: '#004B9D',
    colorAcentoDark: '#60A5FA',
    logoPath: 'bancoprovincia.svg',  // nombre real en assets
  },
  {
    id: 'hipotecario',
    nombre: 'Banco Hipotecario',
    tipo: 'banco_tradicional',
    colorPrimario: '#003DA5',
    colorTexto: 'white',
    colorAcento: '#003DA5',
    colorAcentoDark: '#6EA4F0',
    logoPath: 'hipotecario.svg',
  },
  {
    id: 'icbc',
    nombre: 'ICBC',
    tipo: 'banco_tradicional',
    colorPrimario: '#C8102E',
    colorTexto: 'white',
    colorAcento: '#B80F2A',
    colorAcentoDark: '#F87171',
    logoPath: 'icbc.svg',
  },
  {
    id: 'hsbc',
    nombre: 'HSBC',
    tipo: 'banco_tradicional',
    colorPrimario: '#DB0011',
    colorTexto: 'white',
    colorAcento: '#C4000F',
    colorAcentoDark: '#F87171',
    logoPath: 'hcbc.svg',   // nombre real en assets
  },
  {
    id: 'supervielle',
    nombre: 'Supervielle',
    tipo: 'banco_tradicional',
    colorPrimario: '#E4002B',
    colorTexto: 'white',
    colorAcento: '#C20024',
    colorAcentoDark: '#FB7185',
    logoPath: 'supraville.svg',  // nombre real en assets
  },
  {
    id: 'bancosantafe',
    nombre: 'Banco Santa Fe',
    tipo: 'banco_tradicional',
    colorPrimario: '#6B8E23',
    colorTexto: 'white',
    colorAcento: '#4A6514',
    colorAcentoDark: '#A3CC52',
    logoPath: 'bancosantafe.svg',
  },
  {
    id: 'credicoop',
    nombre: 'Banco Credicoop',
    tipo: 'banco_tradicional',
    colorPrimario: '#005696',
    colorTexto: 'white',
    colorAcento: '#005696',
    colorAcentoDark: '#60A5FA',
    logoPath: 'credicoop.png',
    gradiente: 'linear-gradient(135deg, #005696 0%, #003660 100%)',
  },

  // ── Plataformas de inversión ───────────────────────────────────────────────
  {
    id: 'balanz',
    nombre: 'Balanz',
    tipo: 'plataforma_inversion',
    colorPrimario: '#004A8F',
    colorTexto: 'white',
    colorAcento: '#004A8F',
    colorAcentoDark: '#60A5FA',
    logoPath: 'balanz.png',
    gradiente: 'linear-gradient(135deg, #004A8F 0%, #002D5C 100%)',
  },
  {
    id: 'iol',
    nombre: 'IOL (InvertirOnline)',
    tipo: 'plataforma_inversion',
    colorPrimario: '#00A3E0',
    colorTexto: 'white',
    colorAcento: '#006896',
    colorAcentoDark: '#38BDF8',
    logoPath: 'iol.png',
    gradiente: 'linear-gradient(135deg, #00A3E0 0%, #0077A8 100%)',
  },
]

/**
 * Acentos para entidades extendidas o especiales (ALYCs, crypto, efectivo, personalizada)
 * que pueden llegar desde el backend aunque no figuren en el grid principal de BANKS.
 */
export const EXTRA_BANK_ACCENTS: Record<string, BankAccent> = {
  ieb: { light: '#002F6C', dark: '#6EA4F0' },
  n1u: { light: '#5B46D6', dark: '#A599FF' },
  letsbit: { light: '#7B2CBF', dark: '#C084FC' },
  fiwind: { light: '#007567', dark: '#2DD4BF' },
  ppi: { light: '#1E293B', dark: '#CBD5E1' },
  cohen: { light: '#1B365D', dark: '#7AA8F8' },
  efectivo: { light: '#1A6B3C', dark: '#34C78A' },
  custom: { light: '#475569', dark: '#94A3B8' },
}

const _bankAccentById: Record<string, BankAccent> = {
  ...EXTRA_BANK_ACCENTS,
  ...Object.fromEntries(
    BANKS.map((b) => [b.id, { light: b.colorAcento, dark: b.colorAcentoDark }])
  ),
}

/**
 * Resuelve los colores de acento Light/Dark para una entidad bancaria desde la
 * fuente única de verdad (`banks.ts`), con fallback seguro para entidades desconocidas.
 */
export function getBankAccentColors(bankId?: string | null): BankAccent {
  if (!bankId) return DEFAULT_BANK_ACCENT
  return _bankAccentById[bankId.trim().toLowerCase()] ?? DEFAULT_BANK_ACCENT
}

export const BANK_SECTIONS: { titulo: string; tipo: BankDefinition['tipo'] }[] = [
  { titulo: 'Bancos tradicionales', tipo: 'banco_tradicional' },
  { titulo: 'Billeteras virtuales', tipo: 'billetera_virtual' },
  { titulo: 'Bancos digitales',     tipo: 'banco_digital' },
  { titulo: 'Plataformas de inversión', tipo: 'plataforma_inversion' },
]

/** Colores predefinidos para billeteras personalizadas ("Otra") */
export const CUSTOM_COLORS = [
  '#0D2045',   // primary
  '#1A3D28',   // secondary
  '#8A95A8',   // silver
  '#C9A227',   // gold
  '#00C9B1',   // teal
  '#5C2D91',   // purple
  '#EC0000',   // red
  '#009EE3',   // blue
]
