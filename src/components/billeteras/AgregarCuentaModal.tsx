// Agregar una cuenta (día a día, apartado o inversión) dentro de una billetera.
// Anatomía canónica v3 (Modal + ModalFooter + Hero MontoInput + BankPickerModal settingCard).

import { useEffect, useMemo, useRef, useState } from 'react'
import { sileo } from 'sileo'
import { Pencil, TrendingUp } from '@/components/ui/icons'
import { Button, CollapseToggle, Collapsible, Field, TextoConAyuda } from '@/components/ui'
import Modal from '@/components/ui/Modal/Modal'
import ModalFooter from '@/components/ui/Modal/ModalFooter'
import MontoInput from '@/components/ui/MontoInput/MontoInput'
import { AYUDAS } from '@/data/ayudas'
import { findBankByNombre, getBankById, getBankLogoUrl, getInitials } from '@/lib/utils/billeteras.utils'
import billeteraService from '@/services/billetera.service'
import type { Billetera, Contenedor, EstimacionRendimiento } from '@/types'
import { todayLocal } from '@/components/transacciones/pasosTransaccion'
import {
  camposNuevos,
  datosDeCuenta,
  erroresDeCuenta,
  nombrePorDefecto,
  tasaIngresada,
  type CamposCuenta,
  type ErroresCuenta,
} from '@/lib/utils/formCuenta.utils'
import { nombreRepetido, TEXTO_NOMBRE_REPETIDO } from '@/lib/utils/cuentas.utils'
import { getErrorMessage } from '@/utils/errorMessages'
import { esPunteroFino } from '@/utils/foco'
import { formatMonto, formatPorcentaje } from '@/utils/format'
import {
  sinTasaAutomaticaDePlazoFijo,
  textoDeTasa,
  textoTasaPlazoFijo,
} from '@/lib/utils/tasas.utils'
import CamposDeCuenta from './CamposDeCuenta'
import styles from './AgregarCuentaModal.module.css'

interface AgregarCuentaModalProps {
  contenedor: Contenedor
  onClose: () => void
  onSuccess: (cuenta: Billetera) => void
}

export default function AgregarCuentaModal({
  contenedor,
  onClose,
  onSuccess,
}: AgregarCuentaModalProps) {
  const [hoy] = useState(todayLocal)
  const [campos, setCampos] = useState<CamposCuenta>(() => camposNuevos(hoy))
  const [moneda, setMoneda] = useState<'ARS' | 'USD'>('ARS')
  const [nombre, setNombre] = useState('')
  const [saldo, setSaldo] = useState<number | null>(null)
  const [errores, setErrores] = useState<ErroresCuenta>({})
  const [enviando, setEnviando] = useState(false)
  const [sugerida, setSugerida] = useState<EstimacionRendimiento | null>(null)
  const [editandoTasa, setEditandoTasa] = useState(false)
  const [isEditingName, setIsEditingName] = useState(false)
  const [logoErr, setLogoErr] = useState(false)
  const [tasaPf, setTasaPf] = useState<number | null>(null)
  const enVuelo = useRef(false)
  const formRef = useRef<HTMLFormElement>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const entidad = contenedor.entidad_id

  const bank = useMemo(
    () => (entidad ? getBankById(entidad) : findBankByNombre(contenedor.nombre)),
    [entidad, contenedor.nombre]
  )
  const logoUrl = useMemo(() => (bank ? getBankLogoUrl(bank.logoPath) : ''), [bank])

  // Estima rendimiento automático (con debounce cuando cambia el saldo, igual que BankPickerModal)
  useEffect(() => {
    if (!entidad || campos.plazoFijo) return
    const control = new AbortController()
    const timer = window.setTimeout(() => {
      billeteraService
        .estimarRendimiento(
          { saldo: saldo ?? 0, entidad_id: entidad, moneda, tipo_cuenta: campos.tipo },
          control.signal
        )
        .then(setSugerida)
        .catch(() => setSugerida(null))
    }, 300)
    return () => {
      window.clearTimeout(timer)
      control.abort()
    }
  }, [entidad, moneda, campos.tipo, campos.plazoFijo, saldo])

  // VE: un plazo fijo tradicional en pesos arranca con la tasa de hoy del banco
  const pfTradicionalPesos =
    campos.plazoFijo && moneda === 'ARS' && campos.pfModalidad === 'tradicional'
  const tasaPfTexto = tasaPf != null ? textoDeTasa(tasaPf) : null
  useEffect(() => {
    if (!entidad || !pfTradicionalPesos) return
    const control = new AbortController()
    billeteraService
      .getTasaPlazoFijo(entidad, control.signal)
      .then((r) => {
        setTasaPf(r.tna)
        if (r.tna == null) return
        const texto = textoDeTasa(r.tna)
        setCampos((previo) => (previo.tasa.trim() === '' ? { ...previo, tasa: texto } : previo))
      })
      .catch(() => setTasaPf(null))
    return () => control.abort()
  }, [entidad, pfTradicionalPesos])

  const cambiar = (cambio: Partial<CamposCuenta>) => {
    setCampos((previo) =>
      sinTasaAutomaticaDePlazoFijo({ ...previo, ...cambio }, moneda, tasaPfTexto)
    )
    setErrores({})
  }

  const cambiarMoneda = (m: 'ARS' | 'USD') => {
    setMoneda(m)
    setCampos((previo) => sinTasaAutomaticaDePlazoFijo(previo, m, tasaPfTexto))
  }

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (enviando || enVuelo.current || repetido) return
    const faltan = erroresDeCuenta(campos, hoy)
    setErrores(faltan)
    if (Object.keys(faltan).length > 0) {
      if (faltan.tasa && !campos.plazoFijo) {
        setEditandoTasa(true)
      }
      return
    }

    enVuelo.current = true
    setEnviando(true)
    const monto = campos.plazoFijo ? campos.pfMonto : saldo
    try {
      const cuenta = await billeteraService.create({
        nombre: nombre.trim() || nombrePorDefecto(campos, moneda),
        moneda,
        saldo_inicial: monto ?? 0,
        tna: tasaIngresada(campos.tasa),
        bank_id: entidad,
        contenedor_id: contenedor.id,
        ...datosDeCuenta(campos, moneda),
      })
      sileo.success({ title: 'Cuenta agregada.' })
      onSuccess(cuenta)
      onClose()
    } catch (err: unknown) {
      sileo.error({
        title: getErrorMessage(err, 'No se pudo agregar la cuenta. Probá de nuevo.'),
      })
    } finally {
      enVuelo.current = false
      setEnviando(false)
    }
  }

  const estimacionValida = entidad && !campos.plazoFijo ? sugerida : null
  const tasaSugerida =
    estimacionValida && !estimacionValida.vieja && estimacionValida.tna != null
      ? estimacionValida.tna
      : null
  const tasaManualNum = tasaIngresada(campos.tasa)
  const tasaMostrada = tasaManualNum ?? tasaSugerida
  const mostrarCampoTasa = editandoTasa || Boolean(errores.tasa)

  const nombreMostrado = nombre.trim() || nombrePorDefecto(campos, moneda)
  // VD: aviso inmediato si otra cuenta de esta billetera ya usa el nombre (el servidor lo frena igual)
  const repetido = nombreRepetido(nombreMostrado, contenedor.cuentas ?? [])

  const headerTitle = (
    <div className={styles.headerIdentity}>
      <div className={styles.logoCircle}>
        {logoUrl && !logoErr ? (
          <img
            src={logoUrl}
            alt={bank?.nombre ?? contenedor.nombre}
            className={styles.logoImg}
            onError={() => setLogoErr(true)}
          />
        ) : (
          <span className={styles.logoInitials}>{getInitials(contenedor.nombre)}</span>
        )}
      </div>
      <div className={styles.headerText}>
        {isEditingName ? (
          <div className={styles.inlineNameWrap}>
            <input
              ref={nameInputRef}
              type="text"
              aria-label="Nombre de la cuenta"
              className={styles.inlineNameInput}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              onBlur={() => setIsEditingName(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  setIsEditingName(false)
                } else if (e.key === 'Escape') {
                  e.stopPropagation()
                  setIsEditingName(false)
                }
              }}
              placeholder={nombrePorDefecto(campos, moneda)}
              maxLength={40}
              autoFocus
            />
          </div>
        ) : (
          <button
            type="button"
            className={styles.headerNameBtn}
            onClick={() => setIsEditingName(true)}
            title="Cambiar nombre de la cuenta"
            aria-label={`Nombre de la cuenta: ${nombreMostrado}. Tocá para cambiarlo`}
          >
            <span className={styles.headerTitle} title={nombreMostrado}>
              {nombreMostrado}
            </span>
            <span className={styles.editPencilBadge} aria-hidden="true">
              <Pencil size={13} strokeWidth={2.2} />
            </span>
          </button>
        )}
        {repetido ? (
          <span id="cuenta-nombre-error" className={styles.headerError} role="alert">
            {TEXTO_NOMBRE_REPETIDO}
          </span>
        ) : (
          <span className={styles.headerSub} title={`Nueva cuenta en ${contenedor.nombre}`}>
            Nueva cuenta en {contenedor.nombre}
          </span>
        )}
      </div>
    </div>
  )

  const footerNode = (
    <ModalFooter
      secondary={
        <Button type="button" variant="secondary" fullWidth onClick={onClose} disabled={enviando}>
          Cancelar
        </Button>
      }
      primary={
        <Button
          type="button"
          variant="primary"
          fullWidth
          loading={enviando}
          disabled={repetido}
          onClick={() => formRef.current?.requestSubmit()}
        >
          Agregar cuenta
        </Button>
      }
    />
  )

  return (
    <Modal
      isOpen
      onClose={onClose}
      closeOnOverlayClick={!enviando}
      closeOnEscape={!enviando}
      size="md"
      autoHeight
      title={headerTitle}
      footer={footerNode}
      ariaLabel="Agregar cuenta"
    >
      <form ref={formRef} onSubmit={guardar} data-modal-stack>
        {/* Bloque 1: Saldo hero + selector de moneda integrado (estilo Nueva Billetera / Transacción) */}
        {!campos.plazoFijo && (
          <div data-modal-block>
            <div data-modal-field>
              <MontoInput
                id="cuenta-saldo"
                label="Saldo actual"
                value={saldo}
                onChange={setSaldo}
                moneda={moneda}
                onMonedaChange={cambiarMoneda}
                allowDecimals
                placeholder="0"
                autoFocus={esPunteroFino()}
              />
              <p className={styles.montoHint}>
                {!saldo || saldo <= 0
                  ? 'Sin saldo: todo lo que cargues suma o resta.'
                  : 'Los gastos anteriores a hoy no cambian este saldo.'}
              </p>
            </div>
          </div>
        )}

        {/* Bloque 2: Tipo de cuenta (y datos de plazo fijo si corresponde) */}
        <CamposDeCuenta
          campos={campos}
          onCambiar={cambiar}
          moneda={moneda}
          onMonedaChange={cambiarMoneda}
          errores={errores}
          hoy={hoy}
          permitePlazoFijo
          notaTasa={
            pfTradicionalPesos && tasaPf != null && bank
              ? textoTasaPlazoFijo(bank.nombre, tasaPf)
              : undefined
          }
        />

        {/* Bloque 3: Tarjeta de rendimiento automático + override opcional (estilo BankPickerModal) */}
        {!campos.plazoFijo && (
          <div data-modal-block>
            <div className={styles.rendimientoCard}>
              <div className={styles.rendimientoTop}>
                <div className={styles.rendimientoLeft}>
                  <div className={styles.iconBox} aria-hidden="true">
                    <TrendingUp size={18} strokeWidth={2} />
                  </div>
                  <div className={styles.rendimientoInfo}>
                    <div className={styles.rendimientoLabelRow}>
                      <span className={styles.rendimientoLabel}>
                        <TextoConAyuda
                          texto="Cuánto rinde por año"
                          ayuda={AYUDAS.rendimientoPorAno}
                        />
                      </span>
                      {tasaMostrada != null && (
                        <span className={styles.tasaPill}>
                          {formatPorcentaje(tasaMostrada)} por año
                        </span>
                      )}
                    </div>
                    {(saldo ?? 0) > 0 &&
                    tasaManualNum == null &&
                    estimacionValida?.por_dia != null &&
                    estimacionValida.por_dia > 0 ? (
                      <span className={styles.rendimientoDia}>
                        +{formatMonto(estimacionValida.por_dia, moneda)} por día
                      </span>
                    ) : (
                      <span className={styles.rendimientoSub}>
                        {tasaManualNum != null
                          ? 'Tasa propia cargada'
                          : tasaSugerida != null
                            ? `Tasa automática de ${contenedor.nombre}`
                            : 'Sin tasa automática'}
                      </span>
                    )}
                  </div>
                </div>
                <CollapseToggle
                  expanded={mostrarCampoTasa}
                  onToggle={() => setEditandoTasa((prev) => !prev)}
                  labelCollapsed={tasaMostrada != null ? 'Cambiar' : 'Agregar'}
                  labelExpanded="Ocultar"
                  ariaLabel="Cambiar tasa por año"
                />
              </div>

              <Collapsible open={mostrarCampoTasa}>
                <div className={styles.tasaInputWrap} data-modal-field>
                  <Field
                    id="cuenta-tasa"
                    label="Tasa propia por año"
                    inputMode="decimal"
                    value={campos.tasa}
                    onChange={(tasa) => cambiar({ tasa })}
                    error={errores.tasa}
                    rightSlot={<span className={styles.porciento}>%</span>}
                    placeholder={
                      tasaSugerida != null ? formatPorcentaje(tasaSugerida).replace('%', '') : '0'
                    }
                    hint={
                      tasaSugerida != null
                        ? `Vacío usa la tasa de hoy: ${formatPorcentaje(tasaSugerida)} por año.`
                        : undefined
                    }
                  />
                </div>
              </Collapsible>
            </div>
          </div>
        )}
      </form>
    </Modal>
  )
}
