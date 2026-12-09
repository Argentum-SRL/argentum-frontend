// Cambiar el nombre de una billetera que junta varias cuentas.

import { useState } from 'react'
import { sileo } from 'sileo'
import { Pencil, X } from '@/components/ui/icons'
import { Field } from '@/components/ui'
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
    if (enviando || !nombre.trim()) return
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
    <Modal isOpen onClose={onClose} showHeader={false} noPadding autoHeight
      ariaLabel="Cambiar nombre">
      <form onSubmit={guardar} className={styles.formContainer} data-modal-frame>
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
            <button type="button" className={styles.closeBtn} onClick={onClose}
              aria-label="Cerrar">
              <X size={18} strokeWidth={1.75} />
            </button>
          </div>

          <div className={styles.formFields} data-modal-stack>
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

        <div className={styles.formFooter}>
          <button type="button" className={styles.cancelBtn} onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className={styles.crearBtn}
            disabled={enviando || !nombre.trim()}>
            {enviando ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
