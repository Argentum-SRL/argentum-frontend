import { useState, useRef, useEffect, useCallback } from 'react'
import { Camera } from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import { Button, IconButton, ModalFooter } from '@/components/ui'
import usuarioService from '@/services/usuario.service'
import { useAuth } from '@/hooks/useAuth'
import { sileo } from 'sileo'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import fieldStyles from '@/components/ui/Field/Field.module.css'
import styles from './FotoCropModal.module.css'

interface FotoCropModalProps {
  open: boolean
  onClose: () => void
  onSuccess: (fotoUrl: string) => void
}

const CANVAS_SIZE = 560
const DISPLAY_SIZE = 280
const RATIO = CANVAS_SIZE / DISPLAY_SIZE // 2

export default function FotoCropModal({ open, onClose, onSuccess }: FotoCropModalProps) {
  const { usuario, updateUsuario } = useAuth()

  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [scale, setScale] = useState(1)
  const [isSaving, setIsSaving] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLDivElement>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imageObj = useRef<HTMLImageElement | null>(null)
  const dragStart = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)

  const drawPreview = useCallback(() => {
    if (!canvasRef.current || !imageObj.current) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const C = CANVAS_SIZE

    ctx.clearRect(0, 0, C, C)

    const img = imageObj.current
    const fitScale = C / Math.max(img.naturalWidth, img.naturalHeight)
    const imgW = img.naturalWidth * fitScale
    const imgH = img.naturalHeight * fitScale
    const baseX = (C - imgW) / 2
    const baseY = (C - imgH) / 2

    ctx.save()
    ctx.translate(C / 2, C / 2)
    ctx.scale(scale, scale)
    ctx.translate(-C / 2, -C / 2)
    ctx.drawImage(img, baseX + offset.x, baseY + offset.y, imgW, imgH)
    ctx.restore()
  }, [offset, scale])

  useEffect(() => {
    drawPreview()
  }, [drawPreview])

  const handleClose = () => {
    imageObj.current = null
    setImageSrc(null)
    setOffset({ x: 0, y: 0 })
    setScale(1)
    setIsDragging(false)
    setFieldErrors({})
    onClose()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      setFieldErrors({
        file: 'La foto es muy pesada (máximo 5 MB). Elegí una más liviana.',
      })
      enfocarPrimerError(formRef.current, ['foto-archivo', 'file'])
      return
    }
    setFieldErrors({})

    const reader = new FileReader()
    reader.onload = () => {
      const src = reader.result as string
      const img = new Image()
      img.onload = () => {
        imageObj.current = img
        setOffset({ x: 0, y: 0 })
        setScale(1)
        setImageSrc(src)
      }
      img.src = src
    }
    reader.readAsDataURL(file)
  }

  // Mouse Drag Events
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!imageSrc) return
    dragStart.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y }
    setIsDragging(true)
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragStart.current) return
    setOffset({
      x: dragStart.current.ox + (e.clientX - dragStart.current.x) * RATIO,
      y: dragStart.current.oy + (e.clientY - dragStart.current.y) * RATIO,
    })
  }

  const handleMouseUp = () => {
    dragStart.current = null
    setIsDragging(false)
  }

  // Touch Drag Events
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!imageSrc || e.touches.length !== 1) return
    const touch = e.touches[0]
    dragStart.current = { x: touch.clientX, y: touch.clientY, ox: offset.x, oy: offset.y }
    setIsDragging(true)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!dragStart.current || e.touches.length !== 1) return
    const touch = e.touches[0]
    setOffset({
      x: dragStart.current.ox + (touch.clientX - dragStart.current.x) * RATIO,
      y: dragStart.current.oy + (touch.clientY - dragStart.current.y) * RATIO,
    })
  }

  const handleTouchEnd = () => {
    dragStart.current = null
    setIsDragging(false)
  }

  const handleSave = async () => {
    if (!canvasRef.current || !imageSrc) return
    setIsSaving(true)
    canvasRef.current.toBlob(async (blob) => {
      if (!blob) {
        setIsSaving(false)
        return
      }
      try {
        const file = new File([blob], 'avatar.jpg', { type: 'image/jpeg' })
        const res = await usuarioService.subirFoto(file)
        if (usuario) {
          updateUsuario({ ...usuario, foto_url: res.foto_url })
        }
        onSuccess(res.foto_url)
        sileo.success({ title: 'Foto de perfil actualizada.' })
        handleClose()
      } catch (err: unknown) {
        const campos = erroresPorCampo(err)
        if (Object.keys(campos).length > 0) {
          setFieldErrors(campos)
          enfocarPrimerError(formRef.current, ['foto-archivo', ...Object.keys(campos)])
        } else {
          sileo.error({
            title: getErrorMessage(err, 'No se pudo subir la foto. Probá de nuevo.'),
          })
        }
      } finally {
        setIsSaving(false)
      }
    }, 'image/jpeg', 0.92)
  }

  return (
    <Modal
      isOpen={open}
      onClose={handleClose}
      showHeader={false}
      noPadding
      ariaLabel="Ajustar foto de perfil"
      footer={
        <ModalFooter
          secondary={
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={handleClose}
              disabled={isSaving}
            >
              Cancelar
            </Button>
          }
          primary={
            <Button
              type="button"
              variant="primary"
              fullWidth
              onClick={handleSave}
              loading={isSaving}
              disabled={!imageSrc}
            >
              Guardar foto
            </Button>
          }
        />
      }
    >
      <div className={styles.slidesContainer} data-modal-frame>
        <div className={styles.formContainer}>
          <div className={styles.formHeader}>
            <h2 className={styles.headerTitle}>Ajustar foto de perfil</h2>
            <IconButton
              variant="close"
              size="md"
              onClick={handleClose}
              title="Cerrar"
              aria-label="Cerrar"
            />
          </div>

          <div ref={formRef} className={styles.formBody} data-modal-stack>
            <input
              id="foto-archivo"
              name="file"
              type="file"
              ref={fileInputRef}
              className={styles.hiddenInput}
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              title="Seleccionar foto de perfil"
              aria-label="Seleccionar foto de perfil"
              aria-invalid={fieldErrors.file ? true : undefined}
              aria-describedby={fieldErrors.file ? 'foto-archivo-error' : undefined}
            />
            {fieldErrors.file && (
              <p id="foto-archivo-error" className={fieldStyles.error}>
                {fieldErrors.file}
              </p>
            )}

            {!imageSrc ? (
              <div
                className={styles.dropZone}
                data-modal-block
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    fileInputRef.current?.click()
                  }
                }}
              >
                <Camera size={32} className={styles.dropZoneIcon} />
                <span className={styles.dropZoneText}>Seleccioná una foto</span>
                <span className={styles.dropZoneSubtext}>JPG, PNG o WebP · Máx 5MB</span>
              </div>
            ) : (
              <div className={styles.cropWrapper} data-modal-block>
                <div 
                  className={`${styles.cropArea} ${isDragging ? styles.grabbing : ''}`}
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                >
                  <canvas
                    ref={canvasRef}
                    width={CANVAS_SIZE}
                    height={CANVAS_SIZE}
                    className={styles.cropCanvas}
                  />
                </div>

                <div className={styles.zoomRow} data-modal-field>
                  <span className={styles.zoomLabel}>Zoom</span>
                  <input 
                    type="range" 
                    min="1" 
                    max="3" 
                    step="0.01" 
                    value={scale}
                    onChange={(e) => setScale(parseFloat(e.target.value))}
                    className={styles.zoomSlider}
                    title="Zoom de imagen"
                    aria-label="Zoom de imagen"
                  />
                  <span className={styles.zoomValue}>{Math.round(scale * 100)}%</span>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  shape="pill"
                  onClick={() => {
                    imageObj.current = null
                    setImageSrc(null)
                    setOffset({ x: 0, y: 0 })
                    setScale(1)
                  }}
                >
                  Cambiar foto
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  )
}
