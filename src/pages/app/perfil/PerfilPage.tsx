import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  Coins,
  Shield,
  Bell,
} from '@/components/ui/icons'
import { useAuth } from '@/hooks/useAuth'
import { useScrollFade } from '@/hooks/useScrollFade'
import { sileo } from 'sileo'
import * as authService from '@/services/auth.service'
import usuarioService from '@/services/usuario.service'
import { textoCambioEmail } from '@/utils/cambioEmail'
import { getErrorMessage } from '@/utils/errorMessages'
import type { MetodosLogin } from '@/types'
import FotoCropModal from '@/components/perfil/FotoCropModal'

import { ProfileHero } from './components/ProfileHero'
import { TabFinanzas } from './components/TabFinanzas'
import { TabSeguridad } from './components/TabSeguridad'
import { TabNotificaciones } from './components/TabNotificaciones'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { EditModals } from './components/EditModals'

import styles from './PerfilPage.module.css'
import { useTituloPagina } from '@/hooks/useTituloPagina'

type TabType = 'finanzas' | 'seguridad' | 'notificaciones'

export default function PerfilPage() {
  useTituloPagina('Perfil')
  const { usuario, updateUsuario } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // ── 1. Tab Routing Sync ──────────────────────────────────────────────────
  const tabParam = new URLSearchParams(location.search).get('tab')
  const validTabs: TabType[] = ['finanzas', 'seguridad', 'notificaciones']
  const activeTab: TabType = tabParam === 'peligro' ? 'seguridad' : (tabParam && validTabs.includes(tabParam as TabType) ? (tabParam as TabType) : 'finanzas')

  const handleTabChange = (tab: TabType) => {
    navigate(`/app/perfil?tab=${tab}`, { replace: true })
  }

  // Mostrar el resultado al volver desde el link de confirmación de cambio de email
  const emailCambioProcesadoRef = useRef(false)
  useEffect(() => {
    if (emailCambioProcesadoRef.current) return
    const params = new URLSearchParams(location.search)
    const valor = params.get('email_cambio')
    const resultado = textoCambioEmail(valor)
    if (!resultado) return
    emailCambioProcesadoRef.current = true
    params.delete('email_cambio')
    const qs = params.toString()
    navigate(qs ? `/app/perfil?${qs}` : '/app/perfil', { replace: true })
    if (resultado.tipo === 'ok') {
      usuarioService
        .getMe()
        .then((u) => {
          updateUsuario(u)
          sileo.success({ title: resultado.texto })
        })
        .catch(() => {
          sileo.success({ title: resultado.texto })
        })
    } else {
      sileo.error({ title: resultado.texto })
    }
  }, [location.search, navigate, updateUsuario])

  // ── 2. Login Methods Fetching ────────────────────────────────────────────
  const [metodosLogin, setMetodosLogin] = useState<MetodosLogin | null>(null)
  const [loadingMetodos, setLoadingMetodos] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    const fetchMetodos = async () => {
      setLoadingMetodos(true)
      try {
        const data = await usuarioService.getMetodosLogin(controller.signal)
        if (!controller.signal.aborted) setMetodosLogin(data)
      } catch (err) {
        if (err instanceof Error && (err.name === 'AbortError' || err.name === 'CanceledError')) return
        console.error('Error fetching metodos login:', err)
      } finally {
        if (!controller.signal.aborted) {
          setLoadingMetodos(false)
        }
      }
    }
    fetchMetodos()
    return () => controller.abort()
  }, [usuario])

  // ── 3. Modals Management ─────────────────────────────────────────────────
  const [fotoCropOpen, setFotoCropOpen] = useState(false)
  const [activeModal, setActiveModal] = useState<'datos' | 'email' | null>(null)

  // ── 4. Mobile Carousel Auto-scroll ───────────────────────────────────────
  const controlsRowRef = useRef<HTMLDivElement>(null)

  useScrollFade(controlsRowRef, 'x', 'sm')

  useEffect(() => {
    const container = controlsRowRef.current
    if (!container) return
    const activePill = container.querySelector('[aria-checked="true"]') as HTMLElement | null
    if (activePill) {
      const containerRect = container.getBoundingClientRect()
      const pillRect = activePill.getBoundingClientRect()
      if (pillRect.left < containerRect.left || pillRect.right > containerRect.right) {
        const scrollOffset = activePill.offsetLeft - 16
        container.scrollTo({ left: Math.max(0, scrollOffset), behavior: 'smooth' })
      }
    }
  }, [activeTab])

  const handleVerificarEmailActual = async () => {
    if (!usuario?.email) return
    try {
      await authService.enviarCodigoEmail(usuario.email)
      sileo.success({ title: 'Te va a llegar un código a tu email.' })
      navigate('/auth/verificar-email', { state: { email: usuario.email, from: '/app/perfil' } })
    } catch (err: unknown) {
      sileo.error({ title: getErrorMessage(err, 'No se pudo mandar el código. Probá de nuevo.') })
    }
  }

  return (
    <div className={styles.page}>
      {/* ── Page Header (Idéntico a Transacciones y Presupuestos) ────────── */}
      <div className={styles.pageHeader}>
        <div className={styles.titleGroup}>
          <h1>Perfil</h1>
          <p className={styles.subtitle}>Gestioná tu información personal, finanzas, seguridad y alertas</p>
        </div>
      </div>

      {/* ── Master Profile Hero Card ──────────────────────────────── */}
      <ProfileHero
        usuario={usuario}
        updateUsuario={updateUsuario}
        onOpenCrop={() => setFotoCropOpen(true)}
        onEditDatos={() => setActiveModal('datos')}
      />

      {/* ── Segmented Tab Navigation Bar (Cápsula Oficial / Carrusel Móvil) ──── */}
      <div ref={controlsRowRef} className={styles.controlsRow}>
        <SegmentedControl
          className={styles.navTrack}
          options={[
            { value: 'finanzas', label: 'Finanzas & Moneda', icon: <Coins size={15} /> },
            { value: 'seguridad', label: 'Seguridad', icon: <Shield size={15} /> },
            { value: 'notificaciones', label: 'Notificaciones', icon: <Bell size={15} /> },
          ]}
          value={activeTab}
          onChange={(val) => handleTabChange(val as TabType)}
          ariaLabel="Secciones de perfil"
          layout="inline"
          size="md"
        />
      </div>

      {/* ── Tab Views Content ─────────────────────────────────────── */}
      <main key={activeTab} className={styles.mainContent}>
        {activeTab === 'finanzas' && (
          <TabFinanzas
            usuario={usuario}
            updateUsuario={updateUsuario}
          />
        )}

        {activeTab === 'seguridad' && (
          <TabSeguridad
            usuario={usuario}
            metodosLogin={metodosLogin}
            loadingMetodos={loadingMetodos}
            updateUsuario={updateUsuario}
            onEditEmail={() => setActiveModal('email')}
            onVerificarEmail={handleVerificarEmailActual}
          />
        )}

        {activeTab === 'notificaciones' && (
          <TabNotificaciones />
        )}
      </main>

      {/* ── Unified Edit Modals ────────────────────────────────────── */}
      <EditModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        usuario={usuario}
        updateUsuario={updateUsuario}
      />

      {/* ── Photo Crop Modal ──────────────────────────────────────── */}
      <FotoCropModal
        open={fotoCropOpen}
        onClose={() => setFotoCropOpen(false)}
        onSuccess={() => {}}
      />
    </div>
  )
}
