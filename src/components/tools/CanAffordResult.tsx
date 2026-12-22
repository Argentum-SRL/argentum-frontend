import React from 'react';
import { TrendingUp, Banknote, Wallet, Target, RotateCcw } from '@/components/ui/icons';
import { Button } from '@/components/ui';
import type { CanAffordResult as ICanAffordResult } from '@/types/tools';
import {
  claseResultado,
  filasAhorros,
  lineasSecundariasPermitirse,
  type FilaAhorro,
} from '@/utils/permitirse';
import { formatMonto } from '@/utils/format';
import styles from './ToolsComponents.module.css';

interface CanAffordResultProps {
  resultado: ICanAffordResult;
  onReset: () => void;
  textoReset?: string;
}

const ICONO_AHORRO: Record<string, React.ReactNode> = {
  inversiones: <TrendingUp size={16} />,
  dolares: <Banknote size={16} />,
  apartados: <Wallet size={16} />,
  metas: <Target size={16} />,
};

export const CanAffordResult: React.FC<CanAffordResultProps> = ({
  resultado,
  onReset,
  textoReset = 'Analizar otra compra',
}) => {
  const {
    resultado: resKey,
    titulo,
    linea_principal,
    lineas_plan,
    linea_cotizacion,
    linea_cuentas,
    linea_peso_cuotas,
    linea_ahorros,
    ahorros,
  } = resultado;

  const clase = claseResultado(resKey);
  const filas = filasAhorros(ahorros);
  const lineasSecundarias = lineasSecundariasPermitirse(resultado);

  const tituloColorClass = (() => {
    switch (clase) {
      case 'bien':
        return styles.tituloBien;
      case 'justo':
        return styles.tituloJusto;
      case 'ahorros':
        return styles.tituloAhorros;
      case 'noAlcanza':
        return styles.tituloNoAlcanza;
    }
  })();

  return (
    <div className={styles.card}>
      {/* Título grande con el color del resultado */}
      <h2 className={`${styles.tituloResultado} ${tituloColorClass}`}>
        {titulo}
      </h2>

      {/* Bloque del plan (lineas_plan) si hay cuotas */}
      {lineas_plan && lineas_plan.length > 0 && (
        <div className={styles.bloquePlan}>
          {lineas_plan.map((linea, idx) => (
            <p key={idx} className={styles.lineaPlan}>
              {linea}
            </p>
          ))}
        </div>
      )}

      {/* Cotización si evaluó en dólares */}
      {linea_cotizacion && (
        <p className={styles.lineaSecundaria}>
          {linea_cotizacion}
        </p>
      )}

      {/* Línea principal */}
      <p className={styles.lineaPrincipal}>
        {linea_principal}
      </p>

      {/* Desglose de cuentas cuando hay más de una o falta contexto */}
      {linea_cuentas && (
        <p className={styles.lineaSecundaria}>
          {linea_cuentas}
        </p>
      )}

      {/* Cuánto pesan las cuotas del mes que viene (compras y préstamos), desde el 35% */}
      {linea_peso_cuotas && (
        <p className={styles.lineaSecundaria}>
          {linea_peso_cuotas}
        </p>
      )}

      {/* Bloque de ahorros si hay */}
      {(filas.length > 0 || linea_ahorros) && (
        <div className={styles.bloqueAhorros}>
          {filas.map((f: FilaAhorro) => (
            <div key={f.tipo} className={styles.filaAhorro}>
              <div className={styles.filaAhorroInfo}>
                {ICONO_AHORRO[f.tipo]}
                <span>{f.nombre}</span>
                {f.detalle && (
                  <span className={styles.filaAhorroDetalle}>
                    ({f.detalle})
                  </span>
                )}
              </div>
              <span className={styles.filaAhorroMonto}>
                {formatMonto(f.monto, 'ARS')}
              </span>
            </div>
          ))}

          {linea_ahorros && (
            <div className={styles.lineaAhorrosTexto}>
              {linea_ahorros}
            </div>
          )}
        </div>
      )}

      {/* Líneas secundarias en gris chico (liberación/compensar, reintegro, juntar, frescura, espera) */}
      {lineasSecundarias.length > 0 && (
        <div className={styles.lineasSecundarias}>
          {lineasSecundarias.map((linea, idx) => (
            <p key={idx} className={styles.lineaSecundaria}>
              {linea}
            </p>
          ))}
        </div>
      )}

      {/* Botón para volver a calcular */}
      <Button
        variant="outline"
        onClick={onReset}
        fullWidth
        type="button"
      >
        <span className={styles.btnResetContent}>
          <RotateCcw size={16} />
          <span>{textoReset}</span>
        </span>
      </Button>
    </div>
  );
};

export default CanAffordResult;
