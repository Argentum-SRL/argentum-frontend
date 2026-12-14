import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertCircle, RefreshCw } from '@/components/ui/icons'
import { reportarErrorFrontend } from '@/services/reporteError.service'
import Button from '../Button/Button'
import styles from './WidgetErrorBoundary.module.css'

interface Props {
  children: ReactNode
  title?: string
  fallbackMessage?: string
  onReset?: () => void
  className?: string
}

interface State {
  hasError: boolean
  error: Error | null
}

export class WidgetErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error(`[WidgetErrorBoundary] Error atrapado en "${this.props.title || 'Widget'}":`, error, errorInfo)
    reportarErrorFrontend({
      mensaje: error?.message || String(error),
      stack: error?.stack || errorInfo?.componentStack || null,
      componente: `WidgetErrorBoundary(${this.props.title || 'Widget'})`,
    })
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: null })
    this.props.onReset?.()
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className={`${styles.container} ${this.props.className || ''}`}>
          <div className={styles.iconWrapper}>
            <AlertCircle size={20} />
          </div>
          <p className={styles.title}>
            {this.props.title
              ? `No se pudo cargar "${this.props.title}"`
              : 'No se pudo cargar esta sección'}
          </p>
          <p className={styles.message}>
            {this.props.fallbackMessage || 'Ocurrió un inconveniente al mostrar los datos de esta tarjeta.'}
          </p>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RefreshCw size={14} />}
            onClick={this.handleReset}
          >
            Reintentar
          </Button>
        </div>
      )
    }

    return this.props.children
  }
}

export default WidgetErrorBoundary
