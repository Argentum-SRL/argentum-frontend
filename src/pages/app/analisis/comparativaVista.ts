/** Datos mínimos de inflación y pesos de hoy para decidir si mostrar la nota. */
export interface DatosNotaInflacion {
  inflacion?: { nota?: string | null } | null
  pesos_de_hoy?: { aplicado?: boolean | null } | null
}

/** Datos mínimos de un ciclo disponible para armar la etiqueta del selector. */
export interface OpcionCicloBasica {
  etiqueta: string
  rango_texto: string
  es_actual?: boolean
  dias_transcurridos?: number | null
  dias_totales?: number | null
}

/** Muestra la nota del INDEC solo si existe y no está ya repetida por pesos de hoy. */
export function mostrarNotaInflacion(data: DatosNotaInflacion | null | undefined): boolean {
  return Boolean(data?.inflacion?.nota) && data?.pesos_de_hoy?.aplicado !== true
}

/** Arma la etiqueta de cada opción del selector de ciclos según el rango de pantalla. */
export function etiquetaOpcionCiclo(c: OpcionCicloBasica, esCelular: boolean): string {
  if (esCelular) {
    return c.etiqueta
  }
  const sufijoActual =
    c.es_actual && c.dias_transcurridos != null && c.dias_totales != null
      ? ` (en curso, día ${c.dias_transcurridos} de ${c.dias_totales})`
      : ''
  return `${c.etiqueta} (${c.rango_texto})${sufijoActual}`
}
