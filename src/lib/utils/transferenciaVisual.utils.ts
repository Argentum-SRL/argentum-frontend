import type { Billetera } from '@/types'
import {
  bancoDeCuenta,
  findBankByNombre,
  getBankLogoUrl,
  getInitials,
} from '@/lib/utils/billeteras.utils'
import { nombreCuenta } from '@/lib/utils/cuentas.utils'

export interface WalletVisualInfo {
  nombre: string
  bg: string
  logoUrl: string
  initials: string
}

export function getBankVisuals(billetera?: Billetera, fallbackName = 'Cuenta'): WalletVisualInfo {
  if (!billetera) {
    return {
      nombre: fallbackName,
      bg: '#0D2045',
      logoUrl: '',
      initials: getInitials(fallbackName),
    }
  }

  if (billetera.es_efectivo) {
    return {
      nombre: `Efectivo ${billetera.moneda === 'ARS' ? 'Pesos' : 'Dólares'}`,
      bg: billetera.moneda === 'ARS' ? '#1A3D28' : '#0C3D48',
      logoUrl: '',
      initials: '$',
    }
  }

  const bank = bancoDeCuenta(billetera)
  // Con varias cuentas hace falta el nombre completo: "Galicia" solo no dice cuál.
  const completo = nombreCuenta(billetera)

  return {
    nombre: completo.includes(' · ') ? completo : bank?.nombre || billetera.nombre,
    bg: bank?.colorPrimario || '#0D2045',
    logoUrl: bank ? getBankLogoUrl(bank.logoPath) : '',
    initials: getInitials(bank?.nombre || billetera.nombre),
  }
}

function normalizarNombre(nombre?: string | null): string {
  return (nombre || '').trim().toLowerCase()
}

function buscarBilleteraPorNombre(
  nombre: string | null | undefined,
  billeteras?: Billetera[],
  monedaHint?: string | null
): Billetera | undefined {
  if (!nombre || !billeteras || billeteras.length === 0) return undefined
  const norm = normalizarNombre(nombre)
  if (!norm) return undefined

  const exacta =
    billeteras.find((b) => normalizarNombre(nombreCuenta(b)) === norm) ||
    billeteras.find((b) => normalizarNombre(b.nombre) === norm)
  if (exacta) return exacta

  if (norm.startsWith('efectivo')) {
    const esDolares = /d[oó]lar|usd/i.test(norm) || (monedaHint || '').toUpperCase() === 'USD'
    const monedaBuscada = esDolares ? 'USD' : 'ARS'
    const efectivoExacto = billeteras.find((b) => b.es_efectivo && b.moneda === monedaBuscada)
    if (efectivoExacto) return efectivoExacto
    return billeteras.find((b) => b.es_efectivo)
  }

  return undefined
}

export function getWalletVisualsByName(
  nombre?: string | null,
  billeteras?: Billetera[],
  monedaHint?: string | null,
  fallbackName = 'Cuenta'
): WalletVisualInfo {
  const matched = buscarBilleteraPorNombre(nombre, billeteras, monedaHint)
  if (matched) return getBankVisuals(matched, fallbackName)

  const clean = (nombre || '').trim()
  if (!clean) return getBankVisuals(undefined, fallbackName)

  if (/^efectivo\b/i.test(clean)) {
    const esDolares = /d[oó]lar|usd/i.test(clean) || (monedaHint || '').toUpperCase() === 'USD'
    return {
      nombre: clean,
      bg: esDolares ? '#0C3D48' : '#1A3D28',
      logoUrl: '',
      initials: '$',
    }
  }

  const bank = findBankByNombre(clean)
  if (bank) {
    return {
      nombre: clean,
      bg: bank.colorPrimario || '#0D2045',
      logoUrl: getBankLogoUrl(bank.logoPath),
      initials: getInitials(clean),
    }
  }

  return {
    nombre: clean,
    bg: '#0D2045',
    logoUrl: '',
    initials: getInitials(clean),
  }
}

export interface ResolverBilleterasTransferenciaParams {
  billeteraOrigen?: Billetera
  billeteraDestino?: Billetera
  billeteras?: Billetera[]
  billetera_id?: string | null
  billetera_nombre?: string | null
  billetera_destino_nombre?: string | null
  descripcion?: string | null
  sentido?: string | null
  moneda?: string | null
  moneda_destino?: string | null
}

/**
 * Resuelve las visuales (logo/color/iniciales) de billetera origen y destino
 * para cualquier transferencia en Dashboard, Transacciones, Detalle de Billetera o Transferencias.
 */
export function resolverBilleterasTransferencia(
  params: ResolverBilleterasTransferenciaParams
): { origen: WalletVisualInfo; destino: WalletVisualInfo } | null {
  const {
    billeteraOrigen,
    billeteraDestino,
    billeteras,
    billetera_id,
    billetera_nombre,
    billetera_destino_nombre,
    descripcion,
    sentido,
    moneda,
    moneda_destino,
  } = params

  if (billeteraOrigen && billeteraDestino) {
    return {
      origen: getBankVisuals(billeteraOrigen, 'Origen'),
      destino: getBankVisuals(billeteraDestino, 'Destino'),
    }
  }

  const desc = (descripcion || '').trim()
  let origName: string | null = null
  let destName: string | null = null

  // 1. Modo billetera entrante ("De Galicia" en billetera destino)
  if (sentido === 'entra' && /^de\s+/i.test(desc)) {
    origName = desc.replace(/^de\s+/i, '').trim()
    destName = (billeteraDestino && nombreCuenta(billeteraDestino)) || billetera_nombre || null
  }
  // 2. Ambos nombres explícitos (modo general o modo billetera saliente)
  else if (billetera_nombre && billetera_destino_nombre) {
    origName = billetera_nombre
    destName = billetera_destino_nombre
  }
  // 3. Descripción con flecha ("Galicia → Efectivo Pesos")
  else if (desc.includes('→') || desc.includes('->')) {
    const parts = desc.split(/\s*(?:→|->)\s*/)
    if (parts.length >= 2 && parts[0] && parts[1]) {
      origName = parts[0].trim()
      destName = parts[1].trim()
    }
  }
  // 4. Modo billetera saliente fallback ("A Balanz")
  else if (sentido === 'sale' && /^a\s+/i.test(desc)) {
    origName = (billeteraOrigen && nombreCuenta(billeteraOrigen)) || billetera_nombre || null
    destName = desc.replace(/^a\s+/i, '').trim()
  }

  if (!origName && !destName) return null

  const billById = billetera_id && billeteras ? billeteras.find((b) => b.id === billetera_id) : undefined

  const resolvedOrigen =
    billeteraOrigen && sentido !== 'entra'
      ? getBankVisuals(billeteraOrigen, 'Origen')
      : sentido !== 'entra' && billById &&
          (!origName ||
            [billById.nombre, nombreCuenta(billById)]
              .map(normalizarNombre)
              .includes(normalizarNombre(origName)))
        ? getBankVisuals(billById, 'Origen')
        : getWalletVisualsByName(origName, billeteras, moneda, 'Origen')

  const resolvedDestino =
    billeteraDestino
      ? getBankVisuals(billeteraDestino, 'Destino')
      : sentido === 'entra' && (billeteraOrigen || billById)
        ? getBankVisuals(billeteraOrigen || billById, 'Destino')
        : getWalletVisualsByName(destName, billeteras, moneda_destino || moneda, 'Destino')

  return {
    origen: resolvedOrigen,
    destino: resolvedDestino,
  }
}
