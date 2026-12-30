import React from 'react';
import type { AyudaContenido } from '@/components/ui/AyudaBoton/AyudaBoton';

/**
 * Convierte segmentos entre "**" en elementos <strong>.
 * Si el texto no tiene marcas "**", lo devuelve tal cual.
 */
export function conNegritas(texto: string): React.ReactNode {
  if (!texto.includes('**')) {
    return texto;
  }
  const partes = texto.split('**');
  return partes.map((parte, indice) =>
    indice % 2 === 1
      ? React.createElement('strong', { key: indice }, parte)
      : parte,
  );
}

/**
 * Catálogo centralizado de ayudas contextuales verificadas contra el código.
 */
export type ClaveAyuda =
  | 'montosAnalisis'
  | 'finDeMes'
  | 'cuentaInversion'
  | 'actualizarSaldo'
  | 'fechaSaldo'
  | 'pagarResumen'
  | 'cierreVencimiento'
  | 'compraEnCuotas'
  | 'reintegro'
  | 'queEsEstaPlata'
  | 'aporteMeta'
  | 'presupuestos'
  | 'suscripciones'
  | 'ciclo'
  | 'gastoEnDolares'
  | 'rendimientoPorAno'
  | 'tiposDeCuenta'
  | 'cuentaSiSoloNombras'
  | 'metaConCuentas'
  | 'plazoFijoVencido'
  | 'avisosCuenta'
  | 'deudas';

export const AYUDAS: Record<ClaveAyuda, AyudaContenido> = {
  montosAnalisis: {
    titulo: 'Cómo ver los montos',
    opciones: [
      {
        titulo: 'Tal cual',
        texto:
          'Lo que pagaste o cobraste en ese momento. **Coincide exacto** ' +
          'con tu banco y tus movimientos.',
      },
      {
        titulo: 'En pesos de hoy',
        texto:
          'Trae meses anteriores a precios actuales (inflación del INDEC) ' +
          'para ver **si realmente gastaste más o menos**.',
      },
    ],
    ejemplo:
      'En marzo gastaste **$100.000** en el súper y los precios subieron ' +
      '**20%**. En pesos de hoy, marzo equivale a **$120.000**: si este mes ' +
      'gastaste **$110.000**, en realidad **compraste menos**.',
    nota:
      'Solo aparece cuando mirás en **Pesos**. Como la inflación se publica ' +
      'a mediados del mes siguiente, **lo más reciente se ve igual** en las ' +
      'dos opciones.',
  },
  finDeMes: {
    titulo: 'Cuánto te queda a fin de mes',
    intro:
      'Parte de la plata que tenés hoy en tus cuentas, le suma lo que ' +
      'todavía vas a cobrar en este mes y le resta lo que ya sabés que ' +
      'vas a pagar: resúmenes de tarjeta, cuotas, suscripciones y tus ' +
      'gastos de todos los días según cómo venís gastando. Solo cuenta la ' +
      'plata para gastar: las cuentas del día a día y los apartados de los ' +
      'que salen gastos. No cuenta inversiones, como un plazo fijo, ni lo ' +
      'que apartaste para ahorrar o para una meta.',
    ejemplo:
      'Tenés **$300.000**, te vence la tarjeta por **$180.000** y en lo que ' +
      'queda del mes solés gastar **$90.000**: a fin de mes te quedan ' +
      '**$30.000**.',
    nota:
      'Si hace varios días que no cargás movimientos, el número puede no ' +
      'estar al día.',
  },
  cuentaInversion: {
    titulo: 'Cuenta de inversión',
    intro:
      'Es plata que guardás para el largo plazo o para emergencias, como un ' +
      'plazo fijo o una cuenta que rinde. No suma a tu saldo ni al fin de ' +
      'mes: así esos números muestran solo la plata para el día a día. En ' +
      '¿Me lo puedo permitir? aparece aparte, como ahorro.',
    ejemplo:
      'Tenés **$500.000** en Galicia y **$1.000.000** en una cuenta de ' +
      'inversión: tu saldo dice **$500.000**.',
  },
  actualizarSaldo: {
    titulo: 'Actualizar saldo',
    intro:
      'Sirve cuando el saldo de la app no coincide con el de tu banco. ' +
      'Ponés cuánto tenés de verdad y la diferencia se guarda como un ' +
      'ajuste, que no es ni gasto ni ingreso.',
    ejemplo:
      'La app dice **$120.000** y el banco **$100.000** porque te olvidaste ' +
      'de anotar el súper de **$20.000**: mejor cargá ese gasto, así ' +
      'aparece en tus categorías.',
  },
  fechaSaldo: {
    titulo: 'Desde qué día cuenta tu saldo',
    intro:
      'El saldo que ponés al crear una cuenta cuenta desde ese día. Los ' +
      'movimientos de antes no lo cambian, porque ya estaban descontados en ' +
      'lo que pusiste. Si no coincide con tu banco, usá Actualizar saldo.',
    ejemplo:
      'El 12/11 pusiste que en Galicia tenés **$200.000**. Si después ' +
      'cargás un gasto del 5/11, tu saldo sigue en **$200.000**.',
  },
  pagarResumen: {
    titulo: 'Por qué el pago no es otro gasto',
    intro:
      'Lo que comprás con tarjeta ya cuenta como gasto cuando vence el ' +
      'resumen, o el día que terminás de pagarlo si es antes. Pagar el resumen solo ' +
      'saca la plata de tu cuenta; si fuera otro gasto, lo estarías ' +
      'contando dos veces. Si pagás con pesos lo que compraste en dólares, ' +
      'ese gasto cuenta por lo que te salió en pesos.',
    ejemplo:
      'El 20 de octubre compraste zapatillas por **$60.000** en un pago y ' +
      'el resumen vence el 5 de noviembre: el gasto cuenta en noviembre. ' +
      'Cuando pagás el resumen solo baja tu cuenta.',
  },
  cierreVencimiento: {
    titulo: 'Fechas de la tarjeta',
    intro:
      'Con las fechas del resumen, Argentum sabe en qué resumen pagás cada ' +
      'compra y cuánto vas a pagar cada mes.',
    opciones: [
      {
        titulo: 'Cierre',
        texto:
          'Último día en que una compra entra en ese resumen. Lo que comprás ' +
          'después va al siguiente.',
      },
      {
        titulo: 'Vencimiento',
        texto: 'Hasta qué día tenés para pagar el resumen.',
      },
      {
        titulo: 'Cómo las sigue Argentum',
        texto:
          'Al cargar la tarjeta ponés el próximo cierre y el próximo ' +
          'vencimiento (y el último cierre, si lo tenés). Con eso aprende ' +
          'cada cuánto cierra, por ejemplo el 25 de cada mes o el cuarto ' +
          'jueves, y calcula sola los meses que vienen.',
      },
      {
        titulo: 'Si el banco cambia un solo mes',
        texto:
          'Debajo de las fechas de ese resumen tocá el link para cambiarlas. ' +
          'Cambia solo ese mes y las compras pasan solas al resumen que ' +
          'corresponde.',
      },
      {
        titulo: 'Si cambian para siempre',
        texto:
          'Editá la tarjeta y poné las fechas de tu último resumen. Cambian ' +
          'todos los meses que vienen y las compras pasan solas al resumen ' +
          'que corresponde.',
      },
    ],
    ejemplo:
      'Tu tarjeta cierra el 25 y vence el 5. Una compra del 20/11 la pagás ' +
      'el 5/12 y una del 26/11, el 5/01. Si en diciembre el banco cierra el ' +
      '22, una compra del 23/12 pasa al resumen de enero.',
  },
  compraEnCuotas: {
    titulo: 'Compras en cuotas',
    intro:
      'Cada cuota cuenta como gasto cuando vence, o el día que terminás de pagar el resumen si ' +
      'es antes, no todo junto el día de la compra. Con tarjeta en un pago ' +
      'es igual: cuenta entera cuando vence el resumen. Sin tarjeta ' +
      '(Mercado Crédito y parecidos), cada cuota sale sola de la cuenta que ' +
      'elegiste el día que vence.',
    ejemplo:
      'Compraste una tele de **$600.000** en 6 cuotas de **$100.000**: cada ' +
      'mes suma **$100.000** a tus gastos.',
  },
  reintegro: {
    titulo: 'Reintegro o devolución',
    intro:
      'Se anota en la misma compra: la compra queda con su monto completo y ' +
      'la plata que vuelve se ve aparte. Si la compra fue con tarjeta, ' +
      'elegís si volvió al resumen o a una cuenta.',
    opciones: [
      {
        titulo: 'Reintegro',
        texto: 'Plata que te devuelve el banco o la billetera por una promo.',
      },
      {
        titulo: 'Devolución',
        texto: 'El comercio te devuelve todo o parte de lo que pagaste.',
      },
    ],
    ejemplo:
      'Pagaste **$50.000** en el súper con un **20%** de reintegro: la ' +
      'compra sigue en **$50.000** y aparte ves que te vuelven **$10.000**.',
  },
  queEsEstaPlata: {
    titulo: '¿Qué es esta plata?',
    intro:
      'Cuando te entra plata de una persona, la app te pregunta qué fue ' +
      'para no contarla mal.',
    opciones: [
      {
        titulo: 'Me pagaron',
        texto:
          'Es un ingreso tuyo: un sueldo, una changa o algo que vendiste.',
      },
      {
        titulo: 'Solo pasó por mi cuenta',
        texto:
          'Plata que no es tuya y que vas a pasar a otra persona. No es ni ' +
          'gasto ni ingreso.',
      },
      {
        titulo: 'Me devolvió plata que me debía',
        texto:
          'Lo que le habías prestado a alguien. **No es un ingreso**: ' +
          'baja lo que falta que te devuelva.',
      },
    ],
    ejemplo:
      'Un amigo te pasa **$15.000** para que le pagues la entrada de un ' +
      'recital: es **Solo pasó por mi cuenta**.',
  },
  aporteMeta: {
    titulo: 'Poner plata en una meta',
    intro:
      'No es un gasto: la plata sigue siendo tuya, solo queda apartada. Por ' +
      'eso no suma a tus gastos, pero tampoco cuenta como plata libre para ' +
      'el día a día.',
    ejemplo:
      'Apartás **$50.000** para Bariloche: tus gastos del mes no cambian y ' +
      'esos **$50.000** dejan de contar como plata libre.',
  },
  presupuestos: {
    titulo: 'Cómo funcionan los presupuestos',
    intro:
      'Ponés un tope de gasto para una categoría en cada período. La app te ' +
      'muestra cuánto llevás y te avisa cuando llegás a los porcentajes que ' +
      'elegiste, por ejemplo al 80% y al 100%.',
    ejemplo:
      'Presupuesto de **$100.000** para salidas. Pasó la mitad del mes y ' +
      'gastaste **$70.000**: vas a ver A este ritmo llegás a unos ' +
      '**$140.000**.',
    nota:
      'Esa línea aparece cuando, si seguís gastando igual, te pasarías del ' +
      'tope.',
  },
  suscripciones: {
    titulo: 'Suscripciones',
    intro:
      'Netflix, el gimnasio o la prepaga: las cargás una vez y la app las ' +
      'anota sola cada vez que vencen, con el precio que tengan en ese ' +
      'momento. Un gasto que repetís pero no cargaste como suscripción lo ' +
      'seguís anotando vos cada vez.',
    ejemplo:
      'Cargás Spotify de **$4.000** que se cobra el 10: el 10 de cada mes ' +
      'aparece anotado solo.',
  },
  ciclo: {
    titulo: 'Tu mes',
    intro:
      'En vez de ir del 1 al 30, tus números van del día en que cobrás ' +
      'hasta el día anterior al próximo cobro. Así fin de mes quiere decir ' +
      'hasta que vuelvas a cobrar.',
    ejemplo:
      'Si cobrás el 5, tu mes va del 5 de un mes al 4 del siguiente. Si un mes cobrás el 7, arranca el 7.',
  },
  gastoEnDolares: {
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
  },
  rendimientoPorAno: {
    titulo: 'Cuánto rinde por año',
    intro:
      'Es el porcentaje que tu banco o billetera dice que te paga por año. ' +
      'La app lo usa para estimar cuánto vas a ganar; lo que ganaste de ' +
      'verdad lo anotás vos.',
    ejemplo:
      '**$1.000.000** al **30%** por año rinde unos **$25.000** por mes.',
    nota:
      'Si la cuenta tiene un tope, lo que pasa del tope no rinde. Cuando la ' +
      'tasa sale sola de tu banco o billetera, la app usa la de cada día.',
  },
  tiposDeCuenta: {
    titulo: 'Tipos de cuenta',
    opciones: [
      {
        titulo: 'Día a día',
        texto: 'La plata que usás para pagar y cobrar.',
      },
      {
        titulo: 'Apartado',
        texto:
          'Plata que separaste dentro de la billetera. No cuenta como plata libre, ' +
          'salvo que en los **últimos 2 meses** hayas pagado gastos desde ahí. ' +
          'Si está unido a una meta, siempre es para ahorrar.',
      },
      {
        titulo: 'Inversión',
        texto:
          'Plata a largo plazo o que no podés usar al instante, como un plazo ' +
          'fijo. No suma a tu saldo y no sirve para pagar.',
      },
    ],
    ejemplo:
      'En Mercado Pago tenés **$120.000** disponibles y una reserva de ' +
      '**$200.000** para vacaciones: la reserva es un apartado para ahorrar.',
  },
  cuentaSiSoloNombras: {
    titulo: 'Si nombrás solo la billetera',
    intro:
      'Cuando una billetera tiene varias cuentas en la misma moneda, esta es ' +
      'la que se usa si anotás un movimiento sin decir cuál. Siempre es una ' +
      'cuenta del día a día.',
    ejemplo:
      'Escribís **"gasté 5000 con Galicia"**: sale de la cuenta que elegiste ' +
      'acá.',
  },
  metaConCuentas: {
    titulo: 'Meta con cuentas',
    intro:
      'Podés unir a la meta un apartado para ahorrar o una inversión. Lo que ' +
      'haya en esas cuentas cuenta como avance, y cada cuenta sirve para una ' +
      'sola meta.',
    ejemplo:
      'Unís tu reserva **Vacaciones** con **$200.000** a la meta Bariloche: ' +
      'la meta muestra esos **$200.000** como juntados.',
    nota:
      'Lo que juntaste fuera de esas cuentas, como efectivo en tu casa, se ' +
      'sigue sumando aparte. Si un plazo fijo de la meta vence y lo ' +
      'renovás, sigue en la meta; si vuelve a tu cuenta, la app te pregunta ' +
      'si sigue siendo para la meta.',
  },
  plazoFijoVencido: {
    titulo: 'Plazo fijo vencido',
    intro:
      'Cuando vence, el banco te paga lo que pusiste más el interés. Si lo ' +
      'renovaste, sigue con el total por los días que elijas, a la tasa de ' +
      'hoy de tu banco. Si volvió a tu cuenta, el total pasa a tu cuenta del ' +
      'día a día de esa billetera.',
    ejemplo:
      'Pusiste **$1.000.000** a 30 días y vence con **$1.025.000**: si lo ' +
      'renovás, el nuevo plazo fijo arranca con **$1.025.000**.',
    nota:
      'Si era para una meta y volvió a tu cuenta, decí si la plata sigue ' +
      'siendo para la meta: así queda apartada para ella y la meta no pierde ' +
      'lo que juntaste.',
  },
  avisosCuenta: {
    titulo: 'Avisos de la cuenta',
    intro:
      'La app te avisa cuando tu plata podría rendir más: si una cuenta en pesos ' +
      'no rinde nada, si pasaste el tope hasta donde rinde, si rinde menos ' +
      'que la inflación que se espera o si el banco te cobra comisiones ' +
      'todos los meses.',
    ejemplo:
      'Tenés **$900.000** en una caja de ahorro que no rinde y gastás unos ' +
      '**$600.000** por mes: los **$300.000** que sobran podrían rendir.',
    nota:
      'En una cuenta del día a día solo cuenta lo que pasa de lo que gastás ' +
      'en un mes. En la campanita te llega como mucho un aviso por mes.',
  },
  deudas: {
    titulo: 'Cómo funcionan las deudas',
    opciones: [
      {
        titulo: 'Debés',
        texto:
          'Préstamos, adelantos de sueldo y lo que te prestó alguien. Las ' +
          'cuotas **se anotan solas** el día que vencen: no hace falta ' +
          'cargarlas.',
      },
      {
        titulo: 'Te deben',
        texto:
          'Lo que prestaste. **No cuenta como plata tuya** hasta que te la ' +
          'devuelven.',
      },
      {
        titulo: 'Recordatorios',
        texto: 'Todo lo que vence en los próximos 30 días, también tarjetas y cuotas.',
      },
    ],
    ejemplo:
      'Le prestás **$20.000** a Juan: tu cuenta baja, pero no es un gasto. ' +
      'Cuando te los devuelve, tu cuenta sube y tampoco es un ingreso.',
    nota:
      'De un préstamo, solo los intereses cuentan como gasto. Si no sabés ' +
      'cuánto es la cuota, se estima y la cambiás cuando te la cobren.',
  },
};
