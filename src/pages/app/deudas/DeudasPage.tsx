import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { sileo } from 'sileo'
import { Banknote, Plus, User } from '@/components/ui/icons'
import {
  Button,
  DeudasSkeleton,
  EmptyState,
  ErrorState,
  PageSummaryBar,
  SummaryBarSkeleton,
  TextoConAyuda,
} from '@/components/ui'
import type { SummaryBarItem } from '@/components/ui/PageSummaryBar/PageSummaryBar'
import SegmentedControl from '@/components/ui/SegmentedControl'
import AyudasDeudas from '@/components/deudas/AyudasDeudas'
import DeudaCard from '@/components/deudas/DeudaCard'
import DeudasCerradas from '@/components/deudas/DeudasCerradas'
import VentanasDeudas, { type VentanaDeudas } from '@/components/deudas/VentanasDeudas'
import OtrasDeudas from '@/components/deudas/OtrasDeudas'
import RecordatoriosLista from '@/components/deudas/RecordatoriosLista'
import {
  cerradasDe,
  numeroDe,
  ordenarDeudas,
  pestanaDeudas,
  plural,
  type PestanaDeudas,
} from '@/components/deudas/deudaVista'
import { AYUDAS } from '@/data/ayudas'
import { useResumenDeudas } from '@/hooks/useResumenDeudas'
import { useTituloPagina } from '@/hooks/useTituloPagina'
import billeteraService from '@/services/billetera.service'
import deudasService from '@/services/deudas.service'
import grupoCuotasService from '@/services/grupoCuotas.service'
import type { Billetera } from '@/types'
import type { DeudaCerrada, Recordatorio, ResumenDeudas } from '@/types/deudas'
import type { TotalesGruposCuotas } from '@/types/resumenes'
import { getErrorMessage } from '@/utils/errorMessages'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import styles from './DeudasPage.module.css'

/** Pesos siempre; dólares solo del lado que tenga. */
function itemsDelResumen(resumen: ResumenDeudas): { pesos: SummaryBarItem[]; dolares: SummaryBarItem[] } {
  const debes = resumen.total_debes
  const teDeben = resumen.total_te_deben
  const enDolares = numeroDe(debes.USD) > 0 || numeroDe(teDeben.USD) > 0
  const item = (label: string, valor: number, moneda: 'ARS' | 'USD', highlight = false) => ({
    label,
    value: formatMonto(valor, moneda),
    valorCorto: formatMontoCorto(valor, moneda),
    highlight,
  })
  return {
    pesos: [
      item(enDolares ? 'Debés en Pesos' : 'Debés', numeroDe(debes.ARS), 'ARS', true),
      item(enDolares ? 'Te deben en Pesos' : 'Te deben', numeroDe(teDeben.ARS), 'ARS'),
    ],
    dolares: [
      item('Debés en Dólares', numeroDe(debes.USD), 'USD'),
      item('Te deben en Dólares', numeroDe(teDeben.USD), 'USD'),
    ].filter((_, i) => numeroDe(i === 0 ? debes.USD : teDeben.USD) > 0),
  }
}

export default function DeudasPage() {
  useTituloPagina('Deudas')
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const pestana = pestanaDeudas(searchParams.get('tab'))
  const { resumen, cargando, error, recargar } = useResumenDeudas()
  const [cerradas, setCerradas] = useState<DeudaCerrada[]>([])
  const [recordatorios, setRecordatorios] = useState<Recordatorio[] | null>(null)
  const [errorRecordatorios, setErrorRecordatorios] = useState<string | null>(null)
  const [cuotas, setCuotas] = useState<TotalesGruposCuotas>({})
  const [billeteras, setBilleteras] = useState<Billetera[]>([])
  const [reintentando, setReintentando] = useState(false)
  // Un enlace con ?deuda= abre esa deuda (avisos, Inicio)
  const [modal, setModal] = useState<VentanaDeudas | null>(() => {
    const id = searchParams.get('deuda')
    return id ? { tipo: 'detalle', id } : null
  })
  const [abriendo, setAbriendo] = useState(false)

  const cargarExtras = useCallback(async (signal?: AbortSignal) => {
    const [listaCerradas, avisos, totales, cuentas] = await Promise.allSettled([
      deudasService.getCerradas(signal),
      deudasService.getRecordatorios(signal),
      grupoCuotasService.getTotales(signal),
      billeteraService.list(),
    ])
    if (signal?.aborted) return
    if (listaCerradas.status === 'fulfilled') setCerradas(listaCerradas.value)
    if (totales.status === 'fulfilled') setCuotas(totales.value)
    if (cuentas.status === 'fulfilled') setBilleteras(cuentas.value)
    if (avisos.status === 'fulfilled') {
      setRecordatorios(avisos.value.items)
      setErrorRecordatorios(null)
    } else {
      setErrorRecordatorios(
        getErrorMessage(avisos.reason, 'No se pudieron cargar tus recordatorios. Probá de nuevo.')
      )
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const inicio = window.setTimeout(() => void cargarExtras(controller.signal), 0)
    return () => {
      window.clearTimeout(inicio)
      controller.abort()
    }
  }, [cargarExtras])

  const recargarTodo = useCallback(() => {
    void recargar()
    void cargarExtras()
  }, [recargar, cargarExtras])

  const reintentar = useCallback(async () => {
    if (reintentando) return
    setReintentando(true)
    await Promise.all([recargar(), cargarExtras()])
    setReintentando(false)
  }, [reintentando, recargar, cargarExtras])

  const cambiarPestana = (valor: PestanaDeudas) => {
    setSearchParams(valor === 'debes' ? {} : { tab: valor }, { replace: true })
  }

  const cerrarModal = () => {
    setModal(null)
    if (searchParams.has('deuda')) {
      setSearchParams(pestana === 'debes' ? {} : { tab: pestana }, { replace: true })
    }
  }

  /** El botón de la tarjeta: pide el detalle (qué cuota falta y cuánto) y abre el pago. */
  const abrirPago = async (id: string) => {
    if (abriendo) return
    setAbriendo(true)
    try {
      const detalle = await deudasService.getDetalle(id)
      setModal({ tipo: 'pago', detalle, modo: 'pago' })
    } catch (err: unknown) {
      sileo.error({ title: getErrorMessage(err, 'No se pudo abrir la deuda. Probá de nuevo.') })
    } finally {
      setAbriendo(false)
    }
  }

  const abrirRecordatorio = (r: Recordatorio) => {
    if (r.deuda_id) setModal({ tipo: 'detalle', id: r.deuda_id })
    else navigate(r.tipo === 'resumen_tarjeta' ? '/app/billeteras' : r.deep_link)
  }

  const hoy = resumen?.hoy ?? ''
  const lista = useMemo(() => {
    if (!resumen) return []
    return ordenarDeudas(pestana === 'te_deben' ? resumen.te_deben : resumen.debes)
  }, [resumen, pestana])
  const hayAlgo = Boolean(resumen && (resumen.debes.length > 0 || resumen.te_deben.length > 0))
  const tarjetas = (recordatorios ?? []).filter((r) => r.tipo === 'resumen_tarjeta')
  const totales = resumen ? itemsDelResumen(resumen) : null
  const atrasadas = resumen?.con_atraso ?? 0
  const avisoAtraso = atrasadas > 0
    ? `${plural(atrasadas, 'deuda tiene', 'deudas tienen')} algo vencido.`
    : ''

  const listaDeDeudas = (sentido: 'debes' | 'te_deben') => (
    <>
      {lista.length === 0 ? (
        sentido === 'debes' ? (
          <EmptyState
            icon={Banknote}
            title="No anotaste ninguna deuda."
            description="Si sacás un préstamo, pedís un adelanto o te presta alguien, anotalo acá: Argentum te avisa antes de cada vencimiento."
            actionLabel="Anotar una deuda"
            onActionClick={() => setModal({ tipo: 'nueva' })}
          />
        ) : (
          <EmptyState
            icon={User}
            title="Nadie te debe plata."
            description="Cuando le prestes a alguien, anotalo acá para acordarte de cuánto y cuándo te lo devuelve."
            actionLabel="Anotar lo que prestaste"
            onActionClick={() => setModal({ tipo: 'nueva' })}
          />
        )
      ) : (
        <div className={styles.grid}>
          {lista.map((d) => (
            <DeudaCard
              key={d.id}
              deuda={d}
              hoy={hoy}
              onDetalle={() => setModal({ tipo: 'detalle', id: d.id })}
              onPagar={() => void abrirPago(d.id)}
            />
          ))}
        </div>
      )}
      {sentido === 'debes' && (
        <>
          <AyudasDeudas
            conDeudas={lista.some((d) => numeroDe(d.saldo) > 0)}
            onPlan={() => setModal({ tipo: 'plan' })}
            onFaltaPlata={() => setModal({ tipo: 'falta_plata' })}
          />
          <OtrasDeudas cuotas={cuotas} resumenesDeTarjeta={tarjetas} hoy={hoy} />
        </>
      )}
      <DeudasCerradas
        key={sentido}
        cerradas={cerradasDe(cerradas, sentido)}
        hoy={hoy}
        onAbrir={(id) => setModal({ tipo: 'detalle', id })}
      />
    </>
  )

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.titleGroup}>
          <h1>
            <TextoConAyuda texto="Deudas" ayuda={AYUDAS.deudas} permitirSaltoBoton />
          </h1>
          <p className={styles.subtitle}>Lo que debés, lo que te deben y lo que vence</p>
        </div>
        <Button
          variant="primary"
          size="sm"
          shape="pill"
          leftIcon={<Plus size={15} strokeWidth={2.5} />}
          onClick={() => setModal({ tipo: 'nueva' })}
        >
          <span>Nueva<span className={styles.btnSuffix}> deuda</span></span>
        </Button>
      </header>

      {cargando && !resumen ? (
        <SummaryBarSkeleton items={2} mobileVariant="strip" />
      ) : totales && hayAlgo ? (
        <PageSummaryBar
          items={[...totales.pesos, ...totales.dolares]}
          mobileVariant="strip"
          mobileItems={totales.pesos}
          footer={avisoAtraso || undefined}
          mobileFooter={[...totales.dolares.map((t) => `${t.label}: ${t.value}.`), avisoAtraso]
            .filter(Boolean).join(' ') || undefined}
        />
      ) : null}

      <div className={styles.controlsRow}>
        <SegmentedControl<PestanaDeudas>
          options={[
            { value: 'debes', label: 'Debés' },
            { value: 'te_deben', label: 'Te deben' },
            { value: 'recordatorios', label: 'Recordatorios' },
          ]}
          value={pestana}
          onChange={cambiarPestana}
          ariaLabel="Qué deudas ver"
          size="md"
        />
      </div>

      {cargando && !resumen ? (
        <DeudasSkeleton />
      ) : !resumen ? (
        <ErrorState
          title="No se pudieron cargar tus deudas."
          description={error ?? undefined}
          onRetry={() => void reintentar()}
          retrying={reintentando}
        />
      ) : (
        <div key={pestana} className={styles.content}>
          {pestana !== 'recordatorios' ? listaDeDeudas(pestana) : recordatorios ? (
            <RecordatoriosLista items={recordatorios} hoy={hoy} onAbrir={abrirRecordatorio} />
          ) : errorRecordatorios ? (
            <ErrorState
              title="No se pudieron cargar tus recordatorios."
              description={errorRecordatorios}
              onRetry={() => void reintentar()}
              retrying={reintentando}
            />
          ) : (
            <DeudasSkeleton />
          )}
        </div>
      )}

      <VentanasDeudas
        modal={modal}
        enTeDeben={pestana === 'te_deben'}
        hoy={hoy}
        billeteras={billeteras}
        onAbrir={setModal}
        onClose={cerrarModal}
        onCambio={recargarTodo}
      />
    </div>
  )
}
