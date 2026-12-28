import { useState, useMemo, useCallback, useEffect } from 'react'
import type { Billetera, Transaccion } from '@/types'
import tarjetaService from '@/services/tarjeta.service'
import transaccionService from '@/services/transaccion.service'
import { montoDesdePorcentaje } from '@/utils/ayudasEscritura'
import {
  cuentaElegida,
  cuentasDelReintegro,
  destinoElegido,
  destinoRecordado,
  esReintegroEnPesos,
  type DestinoPlata,
} from '@/utils/reintegroDestino'
import { armarPayloadReintegro } from '@/utils/reintegroPayload'
import type { DestinoReintegro, OpcionesResumenReintegro } from '@/utils/reintegroResumen'

const SIN_BILLETERAS: Billetera[] = []

function todayLocal(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export interface UseReintegroOptions {
  transaccion?: Pick<Transaccion, 'id' | 'reintegro'> | null
  montoCompra: number | null
  fechaCompra: string
  moneda: 'ARS' | 'USD'
  isEdit: boolean
  tarjetaId?: string | null
  billeteras?: Billetera[]
  onReintegroQuitado?: () => void
}

export function useReintegro({
  transaccion,
  montoCompra,
  fechaCompra,
  moneda,
  isEdit,
  tarjetaId = null,
  billeteras = SIN_BILLETERAS,
  onReintegroQuitado,
}: UseReintegroOptions) {
  const tarjetaIdActiva = tarjetaId ?? null
  const conDestino = tarjetaIdActiva != null
  const reintegroExistente = transaccion?.reintegro ?? null
  const [quitado, setQuitado] = useState(false)
  const teniaReintegroInicial = Boolean(!quitado && reintegroExistente)
  const isCompraRecibidaInicial = Boolean(
    !quitado && isEdit && reintegroExistente?.estado === 'recibido'
  )

  const [tieneReintegro, setTieneReintegro] = useState<boolean>(teniaReintegroInicial)
  const [modoMonto, setModoMonto] = useState<'monto' | 'porcentaje' | 'todo'>('monto')
  const [montoManual, setMontoManual] = useState<number | null>(reintegroExistente?.monto ?? null)
  const [montoPesos, setMontoPesos] = useState<number | null>(
    reintegroExistente?.monto_pesos ?? null
  )
  const [porcentaje, setPorcentaje] = useState<number | null>(null)
  const [yaRecibido, setYaRecibido] = useState<boolean>(
    reintegroExistente ? reintegroExistente.estado === 'recibido' : true
  )
  const [fechaRecibido, setFechaRecibido] = useState<string>(
    reintegroExistente?.fecha_recibido || todayLocal()
  )
  const [isQuitting, setIsQuitting] = useState(false)
  const [opcionesResumen, setOpcionesResumen] = useState<OpcionesResumenReintegro | null>(null)
  const [resumenElegido, setResumenElegido] = useState<DestinoReintegro | null>(null)
  const [destinoManual, setDestinoManual] = useState<DestinoPlata | null>(null)
  const [cuentaManual, setCuentaManual] = useState<string | null>(null)
  const [recordado, setRecordado] = useState<{
    tarjetaId: string
    destino: DestinoPlata
    billetera_id: string | null
  } | null>(null)

  // Reset al cambiar transacción
  const [prevTx, setPrevTx] = useState(transaccion)
  if (transaccion !== prevTx) {
    setPrevTx(transaccion)
    const r = transaccion?.reintegro ?? null
    setQuitado(false)
    setTieneReintegro(Boolean(r))
    setModoMonto('monto')
    setMontoManual(r?.monto ?? null)
    setMontoPesos(r?.monto_pesos ?? null)
    setPorcentaje(null)
    setYaRecibido(r ? r.estado === 'recibido' : true)
    setFechaRecibido(r?.fecha_recibido || todayLocal())
    setOpcionesResumen(null)
    setResumenElegido(null)
    setDestinoManual(null)
    setCuentaManual(null)
  }

  // Limpia la elección manual al cambiar de tarjeta
  const [prevTarjetaId, setPrevTarjetaId] = useState(tarjetaIdActiva)
  if (tarjetaIdActiva !== prevTarjetaId) {
    setPrevTarjetaId(tarjetaIdActiva)
    setDestinoManual(null)
    setCuentaManual(null)
  }

  const transaccionId = transaccion?.id ?? null

  useEffect(() => {
    if (!isEdit || !transaccionId || !tieneReintegro) return
    const controller = new AbortController()
    transaccionService
      .getResumenReintegro(transaccionId, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setOpcionesResumen(res)
        }
      })
      .catch(() => {
        // Si falla no muestra nada (queda null; sin cartelito)
        if (!controller.signal.aborted) {
          setOpcionesResumen(null)
        }
      })
    return () => {
      controller.abort()
    }
  }, [transaccionId, isEdit, tieneReintegro, reintegroExistente])

  // Recuerda a dónde volvió el último reintegro de esta tarjeta
  useEffect(() => {
    if (!tieneReintegro || !tarjetaIdActiva) return
    const controller = new AbortController()
    tarjetaService
      .getUltimoReintegro(tarjetaIdActiva, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setRecordado({
            tarjetaId: tarjetaIdActiva,
            destino: res.destino,
            billetera_id: res.billetera_id,
          })
        }
      })
      .catch(() => {
        // Si falla, no se muestra error y se usa el valor por defecto
      })
    return () => {
      controller.abort()
    }
  }, [tieneReintegro, tarjetaIdActiva])

  const destinoActualReintegro: DestinoPlata | null =
    !quitado && reintegroExistente?.estado === 'recibido'
      ? (reintegroExistente.destino ?? null)
      : null
  const cuentaActualReintegro: string | null =
    !quitado && reintegroExistente?.estado === 'recibido'
      ? (reintegroExistente.billetera_id ?? null)
      : null
  const montoPesosActual: number | null =
    !quitado && reintegroExistente?.estado === 'recibido'
      ? (reintegroExistente.monto_pesos ?? null)
      : null

  const recordadoActivo =
    recordado && recordado.tarjetaId === tarjetaIdActiva ? recordado : null

  const cuentas = useMemo(
    () => cuentasDelReintegro(billeteras, moneda, cuentaActualReintegro, conDestino),
    [billeteras, moneda, cuentaActualReintegro, conDestino]
  )

  const destino = destinoElegido(
    destinoManual,
    destinoActualReintegro,
    destinoRecordado(recordadoActivo, cuentas)
  )

  const cuentaId = cuentaElegida(
    cuentaManual,
    cuentaActualReintegro,
    recordadoActivo?.billetera_id ?? null,
    cuentas
  )

  // Monto calculado a partir del porcentaje
  const montoCalculadoPorcentaje = useMemo(() => {
    if (!montoCompra || !porcentaje || porcentaje <= 0) return null
    return montoDesdePorcentaje(montoCompra, porcentaje)
  }, [montoCompra, porcentaje])

  const montoFinal =
    modoMonto === 'todo' ? montoCompra : modoMonto === 'monto' ? montoManual : montoCalculadoPorcentaje

  const isCompraRecibida = isCompraRecibidaInicial && tieneReintegro

  const enPesos =
    (yaRecibido || isCompraRecibida) &&
    conDestino &&
    esReintegroEnPesos(moneda, destino, cuentaId, cuentas)

  const debeGuardarReintegro = teniaReintegroInicial || tieneReintegro

  const quitarReintegroInmediato = useCallback(async () => {
    if (transaccion?.id) {
      setIsQuitting(true)
      try {
        await transaccionService.quitarReintegro(transaccion.id)
      } finally {
        setIsQuitting(false)
      }
    }
    setQuitado(true)
    setTieneReintegro(false)
    setMontoManual(null)
    setMontoPesos(null)
    setPorcentaje(null)
    setOpcionesResumen(null)
    setResumenElegido(null)
    setDestinoManual(null)
    setCuentaManual(null)
    onReintegroQuitado?.()
  }, [transaccion?.id, onReintegroQuitado])

  const guardarReintegro = useCallback(async (txId: string) => {
    const res = armarPayloadReintegro({
      tieneReintegro,
      teniaReintegroInicial,
      isCompraRecibidaInicial,
      modoMonto,
      montoManual,
      porcentaje,
      montoCompra,
      yaRecibido,
      isEdit,
      fechaCompra,
      fechaRecibido,
      hoy: todayLocal(),
      reintegroExistente,
      resumenActual: opcionesResumen?.donde ?? null,
      resumenElegido,
      conDestino,
      destino,
      cuentaId,
      destinoActual: destinoActualReintegro,
      cuentaActual: cuentaActualReintegro,
      enPesos,
      montoPesos,
      montoPesosActual,
    })

    if (res.accion === 'quitar') {
      await transaccionService.quitarReintegro(txId)
    } else if (res.accion === 'guardar') {
      await transaccionService.setReintegro(txId, res.payload)
    }
  }, [
    tieneReintegro,
    teniaReintegroInicial,
    isCompraRecibidaInicial,
    modoMonto,
    montoManual,
    porcentaje,
    montoCompra,
    yaRecibido,
    isEdit,
    fechaCompra,
    fechaRecibido,
    reintegroExistente,
    opcionesResumen?.donde,
    resumenElegido,
    conDestino,
    destino,
    cuentaId,
    destinoActualReintegro,
    cuentaActualReintegro,
    enPesos,
    montoPesos,
    montoPesosActual,
  ])

  return {
    tieneReintegro,
    setTieneReintegro,
    modoMonto,
    setModoMonto,
    montoManual,
    setMontoManual,
    porcentaje,
    setPorcentaje,
    yaRecibido,
    setYaRecibido,
    fechaRecibido,
    setFechaRecibido,
    montoCalculadoPorcentaje,
    montoFinal,
    isCompraRecibida,
    reintegroExistente,
    isQuitting,
    quitarReintegroInmediato,
    guardarReintegro,
    debeGuardarReintegro,
    moneda,
    montoCompra,
    opcionesResumen,
    resumenElegido,
    setResumenElegido,
    conDestino,
    destino,
    setDestino: setDestinoManual,
    cuentaId,
    setCuentaId: setCuentaManual,
    cuentas,
    enPesos,
    montoPesos,
    setMontoPesos,
  }
}
