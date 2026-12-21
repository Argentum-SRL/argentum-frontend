// Cambiar el nombre de una billetera que junta varias cuentas.

import { useState } from 'react'
import { sileo } from 'sileo'
import { Pencil } from '@/components/ui/icons'
import { Button, Field, IconButton, ModalFooter } from '@/components/ui'
import modalStyles from '@/components/ui/Modal/Modal.module.css'
import Modal from '@/components/ui/Modal/Modal'
import contenedoresService from '@/services/contenedores.service'
import type { Contenedor } from '@/types'
import { esPunteroFino } from '@/utils/foco'
import { getErrorMessage } from '@/utils/errorMessages'
import styles from './BankPickerModal.module.css'

interface RenombrarBilleteraModalProps {
  contenedor: Contenedor
  onClose: () => void
  onSuccess: () => void
}

export default function RenombrarBilleteraModal({
  contenedor,
  onClose,
  onSuccess,
}: RenombrarBilleteraModalProps) {
  const [nombre, setNombre] = useState(contenedor.nombre)
  const [enviando, setEnviando] = useState(false)

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (enviando) return
    if (!nombre.trim()) return
    setEnviando(true)
    try {
      await contenedoresService.renombrar(contenedor.id, nombre.trim())
      sileo.success({ title: 'Nombre cambiado.' })
      onSuccess()
      onClose()
    } catch (err: unknown) {
      sileo.error({
        title: getErrorMessage(err, 'No se pudo cambiar el nombre. Probá de nuevo.'),
      })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal isOpen onClose={onClose} closeOnOverlayClick={!enviando} closeOnEscape={!enviando} showHeader={false} noPadding autoHeight
      ariaLabel="Cambiar nombre">
      <form onSubmit={guardar} noValidate className={styles.formContainer} data-modal-frame>
        <div className={`${styles.formBody} ${styles.formBodyWithHeader}`}>
          <div className={styles.formHeader}>
            <div className={`${styles.bankPreview} ${styles.bankPreviewNoMargin}`}>
              <div className={`${styles.settingIconBox} ${styles.iconBoxPrimary}`}>
                <Pencil size={18} strokeWidth={2} />
              </div>
              <div className={styles.bankPreviewInfo}>
                <p className={styles.bankPreviewNombre}>Cambiar nombre</p>
                <p className={styles.bankPreviewTipo}>{contenedor.nombre}</p>
              </div>
            </div>
            <IconButton variant="close" size="md" onClick={onClose} disabled={enviando} aria-label="Cerrar" />
          </div>

          <div className={styles.formFields} data-modal-stack>
            <div data-modal-block>
            <Field
              id="billetera-nombre"
              label="Nombre de la billetera"
              value={nombre}
              onChange={setNombre}
              maxLength={40}
              autoFocus={esPunteroFino()}
            />
            </div>
          </div>
        </div>

        <div className={modalStyles.footer}>
          <ModalFooter
            secondary={
              <Button type="button" variant="secondary" fullWidth onClick={onClose} disabled={enviando}>
                Cancelar
              </Button>
            }
            primary={
              <Button type="submit" variant="primary" fullWidth loading={enviando} disabled={!nombre.trim()}>
                Guardar
              </Button>
            }
          />
        </div>
      </form>
    </Modal>
  )
}
