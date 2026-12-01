import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  EVENTO_SESION_VENCIDA,
  TTL_BORRADOR_MS,
  borrarBorrador,
  claveBorrador,
  guardarBorrador,
  leerBorrador,
  registrarGuardadoEnSesionVencida,
  type EventTargetLike,
  type StorageLike,
} from './useBorrador'

const FRONT_ROOT = path.resolve(__dirname, '../..')

const FORMULARIOS_BORRADOR = [
  'src/components/transacciones/TransaccionModal.tsx',
  'src/components/transferencias/TransferenciaModal.tsx',
  'src/components/presupuestos/PresupuestoModal.tsx',
  'src/components/goals/GoalModal.tsx',
  'src/components/goals/GoalContributionModal.tsx',
  'src/components/suscripciones/SuscripcionModal.tsx',
  'src/components/tarjetas/TarjetaModal.tsx',
  'src/pages/app/analisis/InformeEditor.tsx',
]

function crearMemoriaStorage(): StorageLike & { datos: Map<string, string> } {
  const datos = new Map<string, string>()
  return {
    datos,
    getItem: (k) => datos.get(k) ?? null,
    setItem: (k, v) => {
      datos.set(k, v)
    },
    removeItem: (k) => {
      datos.delete(k)
    },
  }
}

describe('useBorrador (Parte B)', () => {
  it('BO.1 guardarBorrador ignora los campos prohibidos', () => {
    const storage = crearMemoriaStorage()
    const ok = guardarBorrador(
      'prueba',
      {
        descripcion: 'Supermercado',
        monto: 15000,
        password: 'secreto',
        contrasena: 'clave',
        codigo: '123456',
        token: 'abc',
        archivo: 'doc.pdf',
        file: 'foto.jpg',
      },
      storage,
      1_000_000
    )

    expect(ok).toBe(true)
    const raw = storage.getItem(claveBorrador('prueba'))
    expect(raw).not.toBeNull()
    const leido = leerBorrador('prueba', storage, 1_000_000)
    expect(leido).toEqual({
      descripcion: 'Supermercado',
      monto: 15000,
    })
  })

  it('BO.2 un borrador de más de 24 horas no se carga y se borra', () => {
    const storage = crearMemoriaStorage()
    const t0 = 1_700_000_000_000
    guardarBorrador('meta:nueva', { nombre: 'Viaje' }, storage, t0)

    const expirado = leerBorrador(
      'meta:nueva',
      storage,
      t0 + TTL_BORRADOR_MS + 1000
    )
    expect(expirado).toBeNull()
    expect(storage.getItem(claveBorrador('meta:nueva'))).toBeNull()
  })

  it('BO.3 borrarBorrador elimina la clave tras guardar con éxito', () => {
    const storage = crearMemoriaStorage()
    guardarBorrador('presupuesto:nuevo', { nombre: 'Comida' }, storage, 5000)
    expect(storage.getItem(claveBorrador('presupuesto:nuevo'))).not.toBeNull()

    borrarBorrador('presupuesto:nuevo', storage)
    expect(storage.getItem(claveBorrador('presupuesto:nuevo'))).toBeNull()
  })

  it('BO.4 el evento "argentum:sesion-vencida" dispara el guardado', () => {
    const storage = crearMemoriaStorage()
    const listeners = new Map<string, Set<() => void>>()
    const fakeTarget: EventTargetLike = {
      addEventListener: (type, fn) => {
        if (!listeners.has(type)) listeners.set(type, new Set())
        listeners.get(type)!.add(fn)
      },
      removeEventListener: (type, fn) => {
        listeners.get(type)?.delete(fn)
      },
    }

    const desregistrar = registrarGuardadoEnSesionVencida(
      fakeTarget,
      'transaccion:nueva',
      () => ({ monto: 4200, descripcion: 'Café' }),
      storage
    )

    expect(storage.getItem(claveBorrador('transaccion:nueva'))).toBeNull()
    for (const fn of listeners.get(EVENTO_SESION_VENCIDA) ?? []) {
      fn()
    }
    expect(leerBorrador('transaccion:nueva', storage)).toEqual({
      monto: 4200,
      descripcion: 'Café',
    })
    desregistrar()
  })

  it('BO.5 api.ts dispara el evento y los 8 formularios usan useBorrador', () => {
    const apiSrc = fs.readFileSync(
      path.join(FRONT_ROOT, 'src/services/api.ts'),
      'utf8'
    )
    const idxEvento = apiSrc.indexOf('argentum:sesion-vencida')
    const idxLogout = apiSrc.indexOf('logoutGlobal()')
    expect(idxEvento).toBeGreaterThan(-1)
    expect(idxLogout).toBeGreaterThan(idxEvento)

    const sinHook: string[] = []
    for (const rel of FORMULARIOS_BORRADOR) {
      const src = fs.readFileSync(path.join(FRONT_ROOT, rel), 'utf8')
      if (!/useBorrador\s*\(/.test(src)) {
        sinHook.push(rel)
      }
    }
    expect(sinHook).toEqual([])
  })
})
