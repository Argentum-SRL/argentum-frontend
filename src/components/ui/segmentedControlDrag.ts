export interface SegmentRect {
  left: number
  top: number
  width: number
  height: number
  disabled?: boolean
}

/** Umbral mínimo de desplazamiento (px) para distinguir arrastre de clic limpio */
export const SEGMENTED_DRAG_THRESHOLD_PX = 4
/** Pendiente inicial de resistencia elástica (rubber-banding) al superar los extremos */
export const SEGMENTED_RUBBER_FACTOR = 0.25
/** Tope máximo de estiramiento elástico fuera de los límites del riel */
export const SEGMENTED_RUBBER_MAX_PX = 8

/**
 * Aplica resistencia elástica amortiguada estilo iOS cuando la pastilla
 * supera el límite izquierdo (`min`) o derecho (`max`) del riel.
 */
export function aplicarResistenciaElastica(
  valor: number,
  min: number,
  max: number,
  factor = SEGMENTED_RUBBER_FACTOR,
  maxOvershoot = SEGMENTED_RUBBER_MAX_PX,
): number {
  if (maxOvershoot <= 0 || factor <= 0) {
    return Math.min(max, Math.max(min, valor))
  }
  if (valor < min) {
    const exceso = min - valor
    const amortiguado = (exceso * factor * maxOvershoot) / (exceso * factor + maxOvershoot)
    return min - amortiguado
  }
  if (valor > max) {
    const exceso = valor - max
    const amortiguado = (exceso * factor * maxOvershoot) / (exceso * factor + maxOvershoot)
    return max + amortiguado
  }
  return valor
}

/**
 * Encuentra el índice de la opción habilitada más cercana al centro dado.
 */
export function encontrarIndiceMasCercano(
  rects: SegmentRect[],
  centerX: number,
  centerY?: number,
): number {
  let bestIdx = -1
  let bestDist = Infinity

  for (let i = 0; i < rects.length; i++) {
    const r = rects[i]
    if (r.disabled) continue
    const cx = r.left + r.width / 2
    const dx = cx - centerX
    const dy = centerY !== undefined ? r.top + r.height / 2 - centerY : 0
    const dist = Math.hypot(dx, dy)
    if (dist < bestDist) {
      bestDist = dist
      bestIdx = i
    }
  }

  return bestIdx
}

export interface DragPositionParams {
  startClientX: number
  currentClientX: number
  wasDragging: boolean
  baseLeft: number
  thumbWidth: number
  rects: SegmentRect[]
  centerY?: number
  thresholdPx?: number
  factor?: number
  maxOvershoot?: number
}

export interface DragPositionResult {
  isDragging: boolean
  left: number
  nearestIndex: number
}

/**
 * Calcula la posición horizontal instantánea de la pastilla durante el arrastre,
 * aplicando umbral de activación y resistencia elástica en ambos bordes del riel.
 */
export function calcularPosicionArrastre({
  startClientX,
  currentClientX,
  wasDragging,
  baseLeft,
  thumbWidth,
  rects,
  centerY,
  thresholdPx = SEGMENTED_DRAG_THRESHOLD_PX,
  factor = SEGMENTED_RUBBER_FACTOR,
  maxOvershoot = SEGMENTED_RUBBER_MAX_PX,
}: DragPositionParams): DragPositionResult {
  const deltaX = currentClientX - startClientX
  const isDragging = wasDragging || Math.abs(deltaX) >= thresholdPx

  if (!isDragging || rects.length === 0) {
    return {
      isDragging: false,
      left: baseLeft,
      nearestIndex: encontrarIndiceMasCercano(rects, baseLeft + thumbWidth / 2, centerY),
    }
  }

  let minLeft = Infinity
  let maxRight = -Infinity
  for (const r of rects) {
    if (r.left < minLeft) minLeft = r.left
    if (r.left + r.width > maxRight) maxRight = r.left + r.width
  }
  const maxLeft = Math.max(minLeft, maxRight - thumbWidth)
  const rawLeft = baseLeft + deltaX
  const left = aplicarResistenciaElastica(rawLeft, minLeft, maxLeft, factor, maxOvershoot)
  const nearestIndex = encontrarIndiceMasCercano(rects, left + thumbWidth / 2, centerY)

  return {
    isDragging: true,
    left,
    nearestIndex,
  }
}

export interface ReleaseSelectionParams<T extends string = string> {
  isDragging: boolean
  cancelled: boolean
  currentIndex: number
  nearestIndex: number
  options: Array<{ value: T; disabled?: boolean }>
}

/**
 * Determina el nuevo valor a emitir al soltar el arrastre (o null si no corresponde emitir onChange).
 */
export function resolverSeleccionAlSoltar<T extends string = string>({
  isDragging,
  cancelled,
  currentIndex,
  nearestIndex,
  options,
}: ReleaseSelectionParams<T>): T | null {
  if (!isDragging || cancelled) return null
  if (nearestIndex < 0 || nearestIndex >= options.length) return null
  if (nearestIndex === currentIndex) return null
  const target = options[nearestIndex]
  if (!target || target.disabled) return null
  return target.value
}
