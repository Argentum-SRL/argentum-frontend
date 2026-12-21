import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertCircle } from '@/components/ui/icons'
import { reportarErrorFrontend } from '@/services/reporteError.service'
import Button from '../Button/Button'
import Modal from '../Modal/Modal'
import ModalFooter from '../Modal/ModalFooter'
import styles from './ModalErrorBoundary.module.css'

interface Props {
  children: ReactNode
  modalName?: string
  onClose?: () => void
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ModalErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error(`[ModalErrorBoundary] Error atrapado en modal "${this.props.modalName || 'Desconocido'}":`, error, errorInfo)
    reportarErrorFrontend({
      mensaje: error?.message || String(error),
      stack: error?.stack || errorInfo?.componentStack || null,
      componente: `ModalErrorBoundary(${this.props.modalName || 'Modal'})`,
    })
  }

  handleClose = (): void => {
    this.setState({ hasError: false, error: null })
    this.props.onClose?.()
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <Modal
          isOpen={true}
          onClose={this.handleClose}
          size="sm"
          showHeader={false}
          autoHeight
          ariaLabel="No se pudo abrir la ventana"
          footer={
            <ModalFooter
              primary={
                <Button onClick={this.handleClose}>
                  Cerrar
                </Button>
              }
            />
          }
        >
          <div className={styles.modalContent}>
            <div className={styles.iconWrapper}>
              <AlertCircle size={28} />
            </div>
            <h3 className={styles.title}>No se pudo abrir esta ventana</h3>
            <p className={styles.message}>
              Ocurrió un inconveniente al cargar el contenido de este modal. Podés cerrarlo y volver a intentar.
            </p>
          </div>
        </Modal>
      )
    }

    return this.props.children
  }
}

export default ModalErrorBoundary
