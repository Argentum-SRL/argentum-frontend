import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { AYUDAS, type ClaveAyuda } from './ayudas';

const SRC_DIR = path.resolve(__dirname, '..');

/**
 * Mapa de cada ayuda nueva hacia los archivos donde se monta su AyudaBoton.
 */
const USO_ESPERADO: Record<Exclude<ClaveAyuda, 'montosAnalisis'>, string[]> = {
  finDeMes: ['components/dashboard/FinDeMesCard/FinDeMesCard.tsx'],
  cuentaInversion: [
    'components/billeteras/BankPickerModal.tsx',
    'components/billeteras/EditBilleteraModal.tsx',
  ],
  actualizarSaldo: ['components/billeteras/ActualizarSaldoModal.tsx'],
  fechaSaldo: ['components/billeteras/BankPickerModal.tsx'],
  pagarResumen: ['components/tarjetas/PagarResumenModal.tsx'],
  // pedido de Sebastián 01/12: cierreVencimiento también en TarjetaSummary y FechasResumenModal
  cierreVencimiento: [
    'components/tarjetas/TarjetaModal.tsx',
    'components/tarjetas/TarjetaSummary.tsx',
    'components/tarjetas/FechasResumenModal.tsx',
  ],
  compraEnCuotas: ['components/transacciones/GruposCuotasTab.tsx'],
  reintegro: ['components/transacciones/ReintegroPaso.tsx'],
  queEsEstaPlata: ['components/transacciones/QueEsEstaPlataModal.tsx'],
  aporteMeta: ['components/goals/GoalContributionModal.tsx'],
  presupuestos: ['pages/app/presupuestos/PresupuestosPage.tsx'],
  suscripciones: ['pages/app/suscripciones/SuscripcionesPage.tsx'],
  ciclo: ['pages/app/perfil/components/TabFinanzas.tsx'],
  gastoEnDolares: ['components/transacciones/DebitoEnDolares.tsx'],
  rendimientoPorAno: [
    'components/billeteras/BankPickerModal.tsx',
    'components/billeteras/EditBilleteraModal.tsx',
  ],
  tiposDeCuenta: ['components/billeteras/CamposDeCuenta.tsx'],
  cuentaSiSoloNombras: ['components/billeteras/EditBilleteraModal.tsx'],
  metaConCuentas: ['components/goals/MetaCuentasBloque.tsx'],
  // V6: plazo fijo vencido y avisos de la cuenta
  plazoFijoVencido: ['components/billeteras/PlazoFijoVencidoModal.tsx'],
  avisosCuenta: ['components/billeteras/AvisosDeCuenta.tsx'],
  // 7.1 T7a: pantalla Deudas
  deudas: ['pages/app/deudas/DeudasPage.tsx'],
};

const CLAVES_ESPERADAS: ClaveAyuda[] = [
  'montosAnalisis',
  'finDeMes',
  'cuentaInversion',
  'actualizarSaldo',
  'fechaSaldo',
  'pagarResumen',
  'cierreVencimiento',
  'compraEnCuotas',
  'reintegro',
  'queEsEstaPlata',
  'aporteMeta',
  'presupuestos',
  'suscripciones',
  'ciclo',
  'gastoEnDolares',
  'rendimientoPorAno',
  'tiposDeCuenta',
  'cuentaSiSoloNombras',
  'metaConCuentas',
  'plazoFijoVencido',
  'avisosCuenta',
  'deudas',
];

const TERMINOS_PROHIBIDOS = [
  /\bTNA\b/,
  /\bREM\b/,
  /\brecurrentes?\b/i,
  /\bdashboard\b/i,
  /—/,
  /–/,
  /\bPor favor\b/i,
  /\bdebe\s/i,
  /\b(nosotros|nuestro|nuestra|nuestros|nuestras|pudimos|enviamos|mandamos|tenemos)\b/i,
];

describe('AYUDAS (catálogo centralizado de ayuda contextual — fase_k1)', () => {
  it('AY.1: contiene exactamente las 22 claves del catálogo', () => {
    expect(Object.keys(AYUDAS).sort()).toEqual([...CLAVES_ESPERADAS].sort());
  });

  it('AY.2: cada ayuda tiene titulo y al menos intro u opciones', () => {
    for (const [clave, contenido] of Object.entries(AYUDAS)) {
      expect(contenido.titulo.trim().length, `${clave} sin titulo`).toBeGreaterThan(0);
      const tieneIntro = Boolean(contenido.intro && contenido.intro.trim().length > 0);
      const tieneOpciones = Boolean(contenido.opciones && contenido.opciones.length > 0);
      expect(tieneIntro || tieneOpciones, `${clave} sin intro ni opciones`).toBe(true);
    }
  });

  it(
    'AY.3: ningún texto de AYUDAS tiene jerga, rayas largas, Por favor, debe ni primera persona',
    () => {
      for (const [clave, contenido] of Object.entries(AYUDAS)) {
        const textos = [
          contenido.titulo,
          contenido.intro ?? '',
          contenido.ejemplo ?? '',
          contenido.nota ?? '',
          ...(contenido.opciones ?? []).flatMap((o) => [o.titulo, o.texto]),
        ];
        for (const texto of textos) {
          for (const regla of TERMINOS_PROHIBIDOS) {
            expect(regla.test(texto), `${clave} infringe ${regla}: "${texto}"`).toBe(false);
          }
        }
      }
    },
  );

  it('AY.4: cada clave nueva se usa en su archivo destino y AyudaMontosBoton.tsx no existe', () => {
    for (const [clave, rutas] of Object.entries(USO_ESPERADO)) {
      for (const rel of rutas) {
        const rutaAbs = path.join(SRC_DIR, rel);
        const codigo = fs.readFileSync(rutaAbs, 'utf-8');
        expect(codigo, `${rel} debe importar y renderizar TextoConAyuda`).toContain(
          '<TextoConAyuda',
        );
        expect(codigo, `${rel} debe usar AYUDAS.${clave}`).toContain(`AYUDAS.${clave}`);
      }
    }
    const rutaVieja = path.join(SRC_DIR, 'pages/app/analisis/AyudaMontosBoton.tsx');
    expect(fs.existsSync(rutaVieja)).toBe(false);
  });

  it('AY.5: todos los títulos tienen 32 caracteres o menos', () => {
    for (const [clave, contenido] of Object.entries(AYUDAS)) {
      expect(
        contenido.titulo.length,
        `${clave} supera 32 caracteres: "${contenido.titulo}" (${contenido.titulo.length})`,
      ).toBeLessThanOrEqual(32);
    }
  });

  it('AY.6: textos exactos de las 4 ayudas reescritas en fase_k1_correccion1', () => {
    expect(AYUDAS.cuentaInversion).toEqual({
      titulo: 'Cuenta de inversión',
      intro:
        'Es plata que guardás para el largo plazo o para emergencias, como un ' +
        'plazo fijo o una cuenta que rinde. No suma a tu saldo ni al fin de ' +
        'mes: así esos números muestran solo la plata para el día a día. En ' +
        '¿Me lo puedo permitir? aparece aparte, como ahorro.',
      ejemplo:
        'Tenés **$500.000** en Galicia y **$1.000.000** en una cuenta de ' +
        'inversión: tu saldo dice **$500.000**.',
    });

    expect(AYUDAS.aporteMeta).toEqual({
      titulo: 'Poner plata en una meta',
      intro:
        'No es un gasto: la plata sigue siendo tuya, solo queda apartada. Por ' +
        'eso no suma a tus gastos, pero tampoco cuenta como plata libre para ' +
        'el día a día.',
      ejemplo:
        'Apartás **$50.000** para Bariloche: tus gastos del mes no cambian y ' +
        'esos **$50.000** dejan de contar como plata libre.',
    });

    expect(AYUDAS.presupuestos).toEqual({
      titulo: 'Cómo funcionan los presupuestos',
      intro:
        'Ponés un tope de gasto para una categoría en cada ciclo. La app te ' +
        'muestra cuánto llevás y te avisa cuando llegás a los porcentajes que ' +
        'elegiste, por ejemplo al 80% y al 100%.',
      ejemplo:
        'Presupuesto de **$100.000** para salidas. Pasó la mitad del ciclo y ' +
        'gastaste **$70.000**: vas a ver A este ritmo llegás a unos ' +
        '**$140.000**.',
      nota:
        'Esa línea aparece cuando, si seguís gastando igual, te pasarías del ' +
        'tope.',
    });

    expect(AYUDAS.gastoEnDolares).toEqual({
      titulo: 'Gasto en dólares con pesos',
      intro:
        'Si pagás algo en dólares con débito o transferencia desde una cuenta ' +
        'en pesos, la app te sugiere cuántos pesos se descontaron: el dólar ' +
        'oficial de ese día más la percepción, un recargo que suma el banco a ' +
        'esas compras. Si tu banco te cobró otro monto, cambialo antes de ' +
        'guardar.',
      ejemplo:
        'Pagás **US$10** de una app con tu cuenta en pesos: la app te sugiere ' +
        'los pesos con el dólar de hoy más la percepción, y vos podés ' +
        'corregirlo.',
    });
  });

  it('AY.7: la tarjeta en un pago cuenta cuando vence el resumen', () => {
    expect(AYUDAS.pagarResumen.intro).toBe(
      'Lo que comprás con tarjeta ya cuenta como gasto cuando vence el ' +
        'resumen, o el día que terminás de pagarlo si es antes. Pagar el resumen solo ' +
        'saca la plata de tu cuenta; si fuera otro gasto, lo estarías ' +
        'contando dos veces. Si pagás con pesos lo que compraste en dólares, ' +
        'ese gasto cuenta por lo que te salió en pesos.',
    );
    expect(AYUDAS.pagarResumen.ejemplo).toBe(
      'El 20 de octubre compraste zapatillas por **$60.000** en un pago y ' +
        'el resumen vence el 5 de noviembre: el gasto cuenta en noviembre. ' +
        'Cuando pagás el resumen solo baja tu cuenta.',
    );
    expect(AYUDAS.compraEnCuotas.intro).toBe(
      'Cada cuota cuenta como gasto cuando vence, o el día que terminás de pagar el resumen si ' +
        'es antes, no todo junto el día de la compra. Con tarjeta en un pago ' +
        'es igual: cuenta entera cuando vence el resumen. Sin tarjeta ' +
        '(Mercado Crédito y parecidos), cada cuota sale sola de la cuenta que ' +
        'elegiste el día que vence.',
    );
    expect(AYUDAS.compraEnCuotas.ejemplo).toBe(
      'Compraste una tele de **$600.000** en 6 cuotas de **$100.000**: cada ' +
        'mes suma **$100.000** a tus gastos.',
    );

    for (const [clave, contenido] of Object.entries(AYUDAS)) {
      const textos = [
        contenido.titulo,
        contenido.intro ?? '',
        contenido.ejemplo ?? '',
        contenido.nota ?? '',
        ...(contenido.opciones ?? []).flatMap((o) => [o.titulo, o.texto]),
      ];
      for (const texto of textos) {
        expect(texto, `${clave} todavía menciona la regla vieja`).not.toContain(
          'el día de la compra, y en cuotas',
        );
      }
    }
  });
});
