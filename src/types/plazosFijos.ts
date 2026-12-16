// Plazo fijo vencido en la web y avisos de cada cuenta (paso V6, decisiones 16A, 3A y 4A).

/** Un plazo fijo vencido (GET /plazos-fijos/vencidos). */
export interface PlazoFijoVencido {
  billetera_id: string
  nombre_visible: string
  billetera_nombre: string
  moneda: 'ARS' | 'USD'
  fecha_vencimiento: string
  total: number | string
  dias: number
  tna: number | string | null
  tna_hoy: number | string | null
  meta_id: string | null
  meta_nombre: string | null
  cuenta_destino: string | null
}

/** Cómo quedó después de renovar o de pasar la plata a la cuenta. */
export interface PlazoFijoResultado {
  accion: 'renovado' | 'volvio'
  billetera_id: string
  monto: number | string
  fecha_vencimiento: string | null
  tna: number | string | null
  destino_id: string | null
  destino_nombre: string | null
}

/** Un aviso de una cuenta (GET /avisos-cuentas). */
export interface AvisoCuenta {
  billetera_id: string
  tipo: 'tope' | 'inflacion' | 'no_rinde' | 'mantenimiento'
  texto: string
  monto: number | string
  moneda: 'ARS' | 'USD'
}
