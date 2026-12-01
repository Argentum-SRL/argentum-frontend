import { useEffect, useRef } from 'react'
import { sileo } from 'sileo'
import { useTheme } from '@/hooks/useTheme'
import { seCorta } from './avisosLab'
import styles from './MarcoAvisos.module.css'
import { useTituloPagina } from '@/hooks/useTituloPagina'

interface MensajeMostrar {
  accion: 'mostrar'
  id?: string
  tipo: string
  titulo: string
  descripcion?: string
  tema: 'light' | 'dark'
}

const DEMORA_MEDICION_MS = 900

function buscarElementoTitulo(): Element | null {
  const directo = document.querySelector('[data-sileo-title]')
  if (directo) return directo
  const toast = document.querySelector('[data-sileo-toast]')
  if (!toast) return null
  for (const nodo of Array.from(toast.querySelectorAll('*'))) {
    if (nodo.children.length === 0 && (nodo.textContent || '').trim()) {
      return nodo
    }
  }
  return toast
}

/**
 * Marco aislado para renderizar y medir avisos reales de sileo en un iframe.
 */
export default function MarcoAvisos() {
  useTituloPagina('Marco de avisos')
  const temaCtx = useTheme()
  const temaRef = useRef(temaCtx)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    temaRef.current = temaCtx
  }, [temaCtx])

  useEffect(() => {
    const origen = window.location.origin

    const aplicarTema = (tema: 'light' | 'dark') => {
      const ctx = temaRef.current
      if ('setTheme' in ctx && typeof ctx.setTheme === 'function') {
        ctx.setTheme(tema)
      } else if (ctx.theme !== tema) {
        ctx.toggleTheme()
      }
    }

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== origen) return
      const data = event.data as Partial<MensajeMostrar> | null
      if (!data || data.accion !== 'mostrar') return

      const tema = data.tema === 'dark' ? 'dark' : 'light'
      aplicarTema(tema)

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
        timerRef.current = null
      }

      sileo.clear()

      const opciones = data.descripcion
        ? {
            title: data.titulo ?? '',
            description: data.descripcion,
            duration: null as null,
          }
        : {
            title: data.titulo ?? '',
            duration: null as null,
          }

      switch (data.tipo) {
        case 'success':
          sileo.success(opciones)
          break
        case 'error':
          sileo.error(opciones)
          break
        case 'warning':
          sileo.warning(opciones)
          break
        default:
          sileo.info(opciones)
          break
      }

      const idMensaje = data.id ?? ''
      timerRef.current = window.setTimeout(() => {
        const el = buscarElementoTitulo()
        const toastEl = document.querySelector('[data-sileo-toast]')
        const descEl = document.querySelector('[data-sileo-description]')
        const anchoVentana = window.innerWidth
        const rect = el ? el.getBoundingClientRect() : null
        const cardRect = toastEl ? toastEl.getBoundingClientRect() : null
        const descRect = descEl ? descEl.getBoundingClientRect() : null
        const left = rect ? Math.round(rect.left) : 0
        const right = rect ? Math.round(rect.right) : 0
        const rectCardMedida = cardRect
          ? {
              left: cardRect.left,
              right: cardRect.right,
              top: cardRect.top,
              bottom: cardRect.bottom,
            }
          : null
        const cortaTitulo = rect
          ? seCorta(
              {
                left: rect.left,
                right: rect.right,
                top: rect.top,
                bottom: rect.bottom,
              },
              anchoVentana,
              rectCardMedida
            )
          : false
        const cortaDesc = descRect
          ? seCorta(
              {
                left: descRect.left,
                right: descRect.right,
                top: descRect.top,
                bottom: descRect.bottom,
              },
              anchoVentana,
              rectCardMedida
            )
          : false
        const cortado = cortaTitulo || cortaDesc

        if (window.parent && window.parent !== window) {
          window.parent.postMessage(
            {
              accion: 'medida',
              id: idMensaje,
              seCorta: cortado,
              left,
              right,
              anchoVentana,
            },
            origen
          )
        }
      }, DEMORA_MEDICION_MS)
    }

    window.addEventListener('message', onMessage)
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ accion: 'listo' }, origen)
    }

    return () => {
      window.removeEventListener('message', onMessage)
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
    }
  }, [])

  return (
    <div
      className={styles.lienzo}
      aria-label="Marco de vista previa de avisos"
    />
  )
}
