import { useState, useMemo, useRef } from 'react';
import { useScrollFade } from '@/hooks/useScrollFade';
import { EmptyState } from '@/components/ui';
import {
  Transfer,
  Search,
  Wallet,
  CreditCard,
  Bell,
  Trash2,
  Copy,
  Pencil,
  Calendar,
  Clock,
  Target,
  TrendingUp,
  TrendingDown,
  ChartPie,
  Check,
  CircleCheck,
  AlertCircle,
  AlertTriangle,
  Info,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Key,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Filter,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Star,
  Sparkles,
  DollarSign,
  Coins,
  Banknote,
  Save,
  Trophy,
  Globe,
  Mail,
  Download,
  Upload,
  Plus,
  Minus,
  X,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowUpDown,
  Activity,
  History,
  Layers,
  Home,
  LayoutDashboard,
  FileText,
  Archive,
  Phone,
  Smile,
  Users,
  User,
  UserCheck,
  UserX,
  LogOut,
  MoreHorizontal,
  MoreVertical,
  Play,
  Pause,
  PlayCircle,
  PauseCircle,
  Landmark,
  Building2,
  Camera,
  Receipt,
  Unlink,
  Link,
  Keyboard,
  GripHorizontal,
  MessageSquare,
  MessageCircle,
  MessageSquareOff,
  HelpCircle,
} from '@/components/ui/icons';
import type { MotionSignature } from '@/components/ui/icons/core/types';
import { MOTION_SIGNATURES } from '@/components/ui/icons/motion/signatures';
import styles from './IconPlayground.module.css';

interface IconCatalogItem {
  id: string;
  name: string;
  concept: string;
  category: 'Finanzas' | 'Acciones' | 'Navegación' | 'Seguridad' | 'Sistema' | 'Feedback';
  signature: MotionSignature;
  Component: React.ComponentType<{
    size?: number | string;
    strokeWidth?: number | string;
    isHovered?: boolean;
    className?: string;
  }>;
}

const CATALOG: IconCatalogItem[] = [
  // Finanzas
  { id: 'transfer', name: 'Transfer / ArrowRightLeft', concept: 'Transferencia bancaria / flujo bidireccional', category: 'Finanzas', signature: 'directional-flow', Component: Transfer },
  { id: 'wallet', name: 'Wallet', concept: 'Billeteras y fondos disponibles', category: 'Finanzas', signature: 'wallet-clasp', Component: Wallet },
  { id: 'credit-card', name: 'CreditCard', concept: 'Tarjetas de crédito y débito', category: 'Finanzas', signature: 'card-glide', Component: CreditCard },
  { id: 'trending-up', name: 'TrendingUp', concept: 'Ingresos y rendimientos positivos', category: 'Finanzas', signature: 'trend-flow', Component: TrendingUp },
  { id: 'trending-down', name: 'TrendingDown', concept: 'Gastos y salidas de dinero', category: 'Finanzas', signature: 'trend-flow', Component: TrendingDown },
  { id: 'target', name: 'Target', concept: 'Metas de ahorro financiero', category: 'Finanzas', signature: 'ring-focus', Component: Target },
  { id: 'coins', name: 'Coins', concept: 'Monedas y cambio chico', category: 'Finanzas', signature: 'directional-flow', Component: Coins },
  { id: 'banknote', name: 'Banknote', concept: 'Efectivo / pagos contado', category: 'Finanzas', signature: 'bill-float', Component: Banknote },
  { id: 'dollar-sign', name: 'DollarSign', concept: 'Divisas y dólares', category: 'Finanzas', signature: 'directional-flow', Component: DollarSign },
  { id: 'receipt', name: 'Receipt', concept: 'Facturas y tickets fiscales', category: 'Finanzas', signature: 'paper-feed', Component: Receipt },
  { id: 'chart-pie', name: 'ChartPie / PieChart', concept: 'Distribución porcentual de presupuestos', category: 'Finanzas', signature: 'optical-sweep', Component: ChartPie },
  { id: 'landmark', name: 'Landmark', concept: 'Bancos e instituciones bancarias', category: 'Finanzas', signature: 'document-slide', Component: Landmark },
  { id: 'building-2', name: 'Building2', concept: 'Entidades y empresas', category: 'Finanzas', signature: 'document-slide', Component: Building2 },

  // Acciones
  { id: 'search', name: 'Search', concept: 'Búsqueda global y filtrado', category: 'Acciones', signature: 'optical-sweep', Component: Search },
  { id: 'trash', name: 'Trash2', concept: 'Eliminación destructiva de registros', category: 'Acciones', signature: 'lid-open', Component: Trash2 },
  { id: 'copy', name: 'Copy', concept: 'Copiar CBU, alias o ID', category: 'Acciones', signature: 'document-slide', Component: Copy },
  { id: 'pencil', name: 'Pencil / Edit', concept: 'Edición rápida de transacciones', category: 'Acciones', signature: 'pencil-sketch', Component: Pencil },
  { id: 'save', name: 'Save', concept: 'Guardar cambios y configuraciones', category: 'Acciones', signature: 'disk-click', Component: Save },
  { id: 'download', name: 'Download', concept: 'Descargar extractos y comprobantes', category: 'Acciones', signature: 'tray-drop', Component: Download },
  { id: 'upload', name: 'Upload', concept: 'Subir archivos y comprobantes', category: 'Acciones', signature: 'arrow-launch', Component: Upload },
  { id: 'plus', name: 'Plus', concept: 'Nueva transacción o registro', category: 'Acciones', signature: 'cross-rotate', Component: Plus },
  { id: 'minus', name: 'Minus', concept: 'Quitar o restar cuota', category: 'Acciones', signature: 'directional-nudge', Component: Minus },
  { id: 'x', name: 'X', concept: 'Cerrar modal o cancelar', category: 'Acciones', signature: 'cross-rotate', Component: X },
  { id: 'refresh-cw', name: 'RefreshCw', concept: 'Sincronizar saldos y cotizaciones', category: 'Acciones', signature: 'sync-spin', Component: RefreshCw },
  { id: 'rotate-ccw', name: 'RotateCcw / RefreshCcw', concept: 'Deshacer operación o reintentar', category: 'Acciones', signature: 'sync-spin', Component: RotateCcw },
  { id: 'filter', name: 'Filter', concept: 'Filtro embudo de transacciones', category: 'Acciones', signature: 'filter-slide', Component: Filter },
  { id: 'sliders', name: 'SlidersHorizontal', concept: 'Parámetros y filtros avanzados', category: 'Acciones', signature: 'filter-slide', Component: SlidersHorizontal },

  // Seguridad & Autenticación
  { id: 'shield', name: 'Shield', concept: 'Seguridad de cuenta', category: 'Seguridad', signature: 'alert-bounce', Component: Shield },
  { id: 'shield-check', name: 'ShieldCheck', concept: 'Verificación 2FA completada', category: 'Seguridad', signature: 'path-draw', Component: ShieldCheck },
  { id: 'shield-alert', name: 'ShieldAlert', concept: 'Aviso de seguridad o riesgo', category: 'Seguridad', signature: 'alert-bounce', Component: ShieldAlert },
  { id: 'lock', name: 'Lock', concept: 'Bloqueo de tarjetas y credenciales', category: 'Seguridad', signature: 'shackle-unlock', Component: Lock },
  { id: 'key', name: 'Key / KeyRound', concept: 'Llaves criptográficas y tokens', category: 'Seguridad', signature: 'gear-rotate', Component: Key },
  { id: 'eye', name: 'Eye', concept: 'Mostrar contraseña o saldo', category: 'Seguridad', signature: 'iris-blink', Component: Eye },
  { id: 'eye-off', name: 'EyeOff', concept: 'Ocultar contraseña o saldo', category: 'Seguridad', signature: 'iris-blink', Component: EyeOff },
  { id: 'unlink', name: 'Unlink', concept: 'Desvincular servicio externo', category: 'Seguridad', signature: 'document-slide', Component: Unlink },
  { id: 'link', name: 'Link', concept: 'Vincular cuenta bancaria', category: 'Seguridad', signature: 'document-slide', Component: Link },

  // Navegación
  { id: 'arrow-left', name: 'ArrowLeft', concept: 'Volver a la vista previa', category: 'Navegación', signature: 'arrow-thrust', Component: ArrowLeft },
  { id: 'arrow-right', name: 'ArrowRight', concept: 'Continuar paso siguiente', category: 'Navegación', signature: 'arrow-thrust', Component: ArrowRight },
  { id: 'arrow-up-right', name: 'ArrowUpRight', concept: 'Enlace externo / egreso', category: 'Navegación', signature: 'directional-flow', Component: ArrowUpRight },
  { id: 'arrow-down-left', name: 'ArrowDownLeft', concept: 'Entrada / ingreso', category: 'Navegación', signature: 'directional-flow', Component: ArrowDownLeft },
  { id: 'arrow-up-down', name: 'ArrowUpDown', concept: 'Ordenar o intercambiar', category: 'Navegación', signature: 'directional-flow', Component: ArrowUpDown },
  { id: 'chevron-left', name: 'ChevronLeft', concept: 'Página anterior', category: 'Navegación', signature: 'directional-nudge', Component: ChevronLeft },
  { id: 'chevron-right', name: 'ChevronRight', concept: 'Página siguiente', category: 'Navegación', signature: 'directional-nudge', Component: ChevronRight },
  { id: 'chevron-down', name: 'ChevronDown', concept: 'Desplegar acordeón', category: 'Navegación', signature: 'directional-nudge', Component: ChevronDown },
  { id: 'chevron-up', name: 'ChevronUp', concept: 'Plegar acordeón', category: 'Navegación', signature: 'directional-nudge', Component: ChevronUp },
  { id: 'home', name: 'Home', concept: 'Inicio / Vista general', category: 'Navegación', signature: 'document-slide', Component: Home },
  { id: 'layout-dashboard', name: 'LayoutDashboard', concept: 'Tablero de control principal', category: 'Navegación', signature: 'document-slide', Component: LayoutDashboard },

  // Sistema & Entorno
  { id: 'calendar', name: 'Calendar', concept: 'Selector de período y mes', category: 'Sistema', signature: 'calendar-flip', Component: Calendar },
  { id: 'clock', name: 'Clock', concept: 'Horarios y vencimientos', category: 'Sistema', signature: 'clock-tick', Component: Clock },
  { id: 'bell', name: 'Bell', concept: 'Campana de notificaciones', category: 'Sistema', signature: 'pendulum', Component: Bell },
  { id: 'sun', name: 'Sun', concept: 'Tema Modo Claro', category: 'Sistema', signature: 'sun-burst', Component: Sun },
  { id: 'moon', name: 'Moon', concept: 'Tema Modo Oscuro', category: 'Sistema', signature: 'moon-tilt', Component: Moon },
  { id: 'globe', name: 'Globe', concept: 'Internacional y divisas', category: 'Sistema', signature: 'globe-spin', Component: Globe },
  { id: 'activity', name: 'Activity', concept: 'Métricas en tiempo real', category: 'Sistema', signature: 'trend-flow', Component: Activity },
  { id: 'history', name: 'History', concept: 'Registro de auditoría', category: 'Sistema', signature: 'sync-spin', Component: History },
  { id: 'layers', name: 'Layers', concept: 'Grupos de cuotas', category: 'Sistema', signature: 'document-slide', Component: Layers },
  { id: 'file-text', name: 'FileText', concept: 'Resumen mensual PDF', category: 'Sistema', signature: 'document-slide', Component: FileText },
  { id: 'archive', name: 'Archive', concept: 'Registros archivados', category: 'Sistema', signature: 'lid-open', Component: Archive },
  { id: 'mail', name: 'Mail', concept: 'Correo y notificaciones push', category: 'Sistema', signature: 'envelope-open', Component: Mail },
  { id: 'phone', name: 'Phone', concept: 'Soporte y contacto WhatsApp', category: 'Sistema', signature: 'pendulum', Component: Phone },
  { id: 'camera', name: 'Camera', concept: 'Captura de comprobante', category: 'Sistema', signature: 'shutter-snap', Component: Camera },
  { id: 'keyboard', name: 'Keyboard', concept: 'Atajos de teclado', category: 'Sistema', signature: 'disk-click', Component: Keyboard },
  { id: 'grip-horizontal', name: 'GripHorizontal', concept: 'Reordenar widgets', category: 'Sistema', signature: 'directional-flow', Component: GripHorizontal },
  { id: 'log-out', name: 'LogOut', concept: 'Cerrar sesión segura', category: 'Sistema', signature: 'exit-door', Component: LogOut },

  // Feedback & Social
  { id: 'check', name: 'Check', concept: 'Operación confirmada', category: 'Feedback', signature: 'path-draw', Component: Check },
  { id: 'circle-check', name: 'CircleCheck / CheckCircle2', concept: 'Éxito verificado', category: 'Feedback', signature: 'path-draw', Component: CircleCheck },
  { id: 'alert-circle', name: 'AlertCircle', concept: 'Error o validación requerida', category: 'Feedback', signature: 'alert-bounce', Component: AlertCircle },
  { id: 'alert-triangle', name: 'AlertTriangle', concept: 'Precaución de saldo bajo', category: 'Feedback', signature: 'alert-bounce', Component: AlertTriangle },
  { id: 'info', name: 'Info', concept: 'Información y tooltips', category: 'Feedback', signature: 'info-nod', Component: Info },
  { id: 'help-circle', name: 'HelpCircle', concept: 'Centro de ayuda y dudas', category: 'Feedback', signature: 'info-nod', Component: HelpCircle },
  { id: 'star', name: 'Star', concept: 'Marcador de favoritos', category: 'Feedback', signature: 'star-sparkle', Component: Star },
  { id: 'sparkles', name: 'Sparkles', concept: 'Sugerencias inteligentes', category: 'Feedback', signature: 'star-sparkle', Component: Sparkles },
  { id: 'trophy', name: 'Trophy', concept: 'Objetivo de ahorro cumplido', category: 'Feedback', signature: 'trophy-lift', Component: Trophy },
  { id: 'smile', name: 'Smile', concept: 'Satisfacción y balance positivo', category: 'Feedback', signature: 'iris-blink', Component: Smile },
  { id: 'user', name: 'User', concept: 'Perfil individual', category: 'Feedback', signature: 'avatar-nod', Component: User },
  { id: 'users', name: 'Users', concept: 'Cuentas conjuntas y familia', category: 'Feedback', signature: 'avatar-nod', Component: Users },
  { id: 'user-check', name: 'UserCheck', concept: 'Contacto verificado', category: 'Feedback', signature: 'avatar-nod', Component: UserCheck },
  { id: 'user-x', name: 'UserX', concept: 'Usuario bloqueado', category: 'Feedback', signature: 'avatar-nod', Component: UserX },
  { id: 'message-square', name: 'MessageSquare', concept: 'Comentarios de movimientos', category: 'Feedback', signature: 'alert-bounce', Component: MessageSquare },
  { id: 'message-circle', name: 'MessageCircle', concept: 'Chat de soporte', category: 'Feedback', signature: 'alert-bounce', Component: MessageCircle },
  { id: 'message-square-off', name: 'MessageSquareOff', concept: 'Silenciar alertas', category: 'Feedback', signature: 'alert-bounce', Component: MessageSquareOff },
  { id: 'more-horizontal', name: 'MoreHorizontal', concept: 'Menú contextual de fila', category: 'Feedback', signature: 'stagger-wave', Component: MoreHorizontal },
  { id: 'more-vertical', name: 'MoreVertical', concept: 'Menú contextual de tarjeta', category: 'Feedback', signature: 'stagger-wave', Component: MoreVertical },
  { id: 'play', name: 'Play', concept: 'Reanudar suscripción', category: 'Feedback', signature: 'directional-flow', Component: Play },
  { id: 'pause', name: 'Pause', concept: 'Pausar débito automático', category: 'Feedback', signature: 'directional-flow', Component: Pause },
  { id: 'play-circle', name: 'PlayCircle', concept: 'Reproducir tutorial', category: 'Feedback', signature: 'directional-flow', Component: PlayCircle },
  { id: 'pause-circle', name: 'PauseCircle', concept: 'Pausar regla automática', category: 'Feedback', signature: 'directional-flow', Component: PauseCircle },
];

export function IconPlayground() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [iconSize, setIconSize] = useState<number>(24);
  const [iconStroke, setIconStroke] = useState<number>(2);
  const [replayTrigger, setReplayTrigger] = useState<number>(0);
  const [forceReducedMotion, setForceReducedMotion] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useScrollFade(rootRef, 'y', 'sm');

  const categories = ['Todas', 'Finanzas', 'Acciones', 'Seguridad', 'Navegación', 'Sistema', 'Feedback'];

  const filteredItems = useMemo(() => {
    return CATALOG.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.concept.toLowerCase().includes(search.toLowerCase()) ||
        item.signature.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = selectedCategory === 'Todas' || item.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [search, selectedCategory]);

  return (
    <div
      ref={rootRef}
      className={`${styles.root} pt-[calc(env(safe-area-inset-top,0px)+var(--mobile-top-clearance,48px))] md:pt-8`}
      data-reduced-motion={forceReducedMotion ? 'true' : undefined}
    >
      {/* ── Coherence & Quality Assurance Banner ────────────────────────────── */}
      <div className={styles.banner}>
        <div className={styles.bannerTop}>
          <div>
            <div className={styles.badgeRow}>
              <span className={`${styles.badge} ${styles.badgePrimary}`}>
                Argentum Icon System · Calidad Animate UI
              </span>
              <span className={`${styles.badge} ${styles.badgeSuccess}`}>
                100% SVG Vectorial
              </span>
              <span className={`${styles.badge} ${styles.badgeInfo}`}>
                Cero Scale/Pop en Wrapper
              </span>
            </div>
            <h1 className={styles.title}>
              Catálogo de Iconografía Animada e Inspección de Movimiento
            </h1>
            <p className={styles.description}>
              Cada icono posee geometría Lucide normalizada (viewBox 24x24, stroke 2px, stroke-linecap round),
              animaciones internas a nivel de path/group/stroke con Motion y detección automática de hover en
              botones contenedores sin depender de estado local ni transformaciones genéricas.
            </p>
          </div>

          <div className={styles.bannerActions}>
            <button
              type="button"
              onClick={() => setReplayTrigger((prev) => prev + 1)}
              className={styles.replayBtn}
            >
              Replay Global (Disparar Todos)
            </button>
            <button
              type="button"
              onClick={() => setForceReducedMotion((prev) => !prev)}
              className={`${styles.motionToggleBtn} ${forceReducedMotion ? styles.motionToggleBtnActive : ''}`}
            >
              {forceReducedMotion ? 'Reduced Motion: ON' : 'Reduced Motion: OFF'}
            </button>
          </div>
        </div>

        {/* ── Visual System Consistency Metrics ── */}
        <div className={styles.metricsGrid}>
          <div>
            <div className={styles.metricLabel}>Total en Catálogo</div>
            <div className={styles.metricValue}>{CATALOG.length} Iconos Especializados</div>
          </div>
          <div>
            <div className={styles.metricLabel}>Geometría Normalizada</div>
            <div className={styles.metricValue}>24 × 24 · viewBox Uniforme</div>
          </div>
          <div>
            <div className={styles.metricLabel}>Herencia de Color</div>
            <div className={`${styles.metricValue} ${styles.metricValueSuccess}`}>currentColor (CSS Compatible)</div>
          </div>
          <div>
            <div className={styles.metricLabel}>Detección de Contenedor</div>
            <div className={`${styles.metricValue} ${styles.metricValueInfo}`}>Parent-Hover Automático</div>
          </div>
        </div>
      </div>

      {/* ── Filters & Controls Toolbar ────────────────────────────────────── */}
      <div className={styles.toolbar}>
        <div className={styles.categoriesWrap}>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`${styles.categoryBtn} ${selectedCategory === cat ? styles.categoryBtnActive : ''}`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className={styles.controlsWrap}>
          <input
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            aria-label="Buscar íconos"
            placeholder="Buscar por nombre, concepto o motion signature..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={styles.searchInput}
          />

          <div className={styles.pillGroup}>
            <span>Tamaño:</span>
            {[20, 24, 32].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setIconSize(s)}
                className={`${styles.pillOption} ${iconSize === s ? styles.pillOptionActive : ''}`}
              >
                {s}px
              </button>
            ))}
          </div>

          <div className={styles.pillGroup}>
            <span>Stroke:</span>
            {[1.5, 2, 2.5].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setIconStroke(w)}
                className={`${styles.pillOption} ${iconStroke === w ? styles.pillOptionActive : ''}`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Icon Cards Grid ────────────────────────────────────────────────── */}
      <div className={styles.cardsGrid}>
        {filteredItems.map((item) => {
          const signatureMeta = MOTION_SIGNATURES[item.signature];
          const IconComp = item.Component;

          return (
            <div key={`${item.id}-${replayTrigger}`} className={styles.iconCard}>
              <div>
                <div className={styles.cardHeader}>
                  <div className={styles.cardTitleGroup}>
                    <span className={styles.cardName}>{item.name}</span>
                    <span className={styles.cardConcept}>{item.concept}</span>
                  </div>
                  <span className={styles.categoryChip}>{item.category}</span>
                </div>

                {/* Icon stage center with isolated hover testing */}
                <div className={styles.stage}>
                  <div className={styles.stageTrigger}>
                    <IconComp size={iconSize} strokeWidth={iconStroke} />
                  </div>
                  <span className={styles.stageHint}>hover me</span>
                </div>
              </div>

              <div>
                {/* Motion Signature & Description */}
                <div className={styles.signatureBox}>
                  <div className={styles.signatureHead}>
                    <span className={styles.signatureName}>{item.signature}</span>
                    <span className={styles.signatureCat}>{signatureMeta?.category || 'Custom'}</span>
                  </div>
                  <p className={styles.signatureDesc}>
                    {signatureMeta?.description || 'Animación SVG interna'}
                  </p>
                </div>

                {/* Parent Hover Live Test Button */}
                <button
                  type="button"
                  className={styles.testBtn}
                  title="Hover sobre todo este botón dispara la animación del icono automáticamente sin hooks locales"
                >
                  <IconComp size={16} strokeWidth={iconStroke} className={styles.testBtnIcon} />
                  <span>Probar en Botón (Parent Hover)</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredItems.length === 0 && (
        <EmptyState
          variant="compact"
          icon={Search}
          title="No se encontraron iconos"
          description="Probá con otro término o seleccioná la categoría «Todas»."
          actionLabel="Limpiar filtros"
          onActionClick={() => {
            setSearch('');
            setSelectedCategory('Todas');
          }}
        />
      )}
    </div>
  );
}
