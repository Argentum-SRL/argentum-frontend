import React, { useState } from 'react';
import { Info } from '@/components/ui/icons';
import { conNegritas } from '@/data/ayudas';
import Modal from '../Modal/Modal';
import styles from './AyudaBoton.module.css';

export interface AyudaOpcion {
  titulo: string;
  texto: string;
}

export interface AyudaContenido {
  titulo: string;
  intro?: string;
  opciones?: AyudaOpcion[];
  ejemplo?: string;
  nota?: string;
}

export interface AyudaBotonProps {
  ayuda: AyudaContenido;
}

export interface AyudaIconoProps {
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  ariaLabel: string;
  title?: string;
}

/**
 * Botón compacto de información con ícono Info y área táctil ampliada.
 */
export const AyudaIcono: React.FC<AyudaIconoProps> = ({
  onClick,
  ariaLabel,
  title,
}) => (
  <button
    type="button"
    className={styles.infoBtn}
    onClick={onClick}
    title={title ?? ariaLabel}
    aria-label={ariaLabel}
  >
    <Info size={14} />
  </button>
);

/**
 * Botón de ayuda contextual unificado que abre un modal explicativo.
 */
export const AyudaBoton: React.FC<AyudaBotonProps> = ({ ayuda }) => {
  const [abierto, setAbierto] = useState(false);
  const etiqueta = `Ver explicación: ${ayuda.titulo}`;

  return (
    <>
      <AyudaIcono
        ariaLabel={etiqueta}
        title={etiqueta}
        onClick={(e) => {
          e.stopPropagation();
          setAbierto(true);
        }}
      />

      <Modal
        isOpen={abierto}
        onClose={() => setAbierto(false)}
        title={ayuda.titulo}
        ariaLabel={ayuda.titulo}
        size="sm"
      >
        <div className={styles.cuerpo} data-modal-block>
          {ayuda.intro && (
            <p className={styles.introTexto}>{conNegritas(ayuda.intro)}</p>
          )}

          {ayuda.opciones && ayuda.opciones.length > 0 && (
            <div className={styles.opciones}>
              {ayuda.opciones.map((opcion) => (
                <div key={opcion.titulo} className={styles.opcionCard}>
                  <h4 className={styles.opcionTitulo}>{opcion.titulo}</h4>
                  <p className={styles.opcionDesc}>
                    {conNegritas(opcion.texto)}
                  </p>
                </div>
              ))}
            </div>
          )}

          {ayuda.ejemplo && (
            <div className={styles.ejemploBox}>
              <span className={styles.ejemploEyebrow}>Por ejemplo</span>
              <p className={styles.ejemploTexto}>
                {conNegritas(ayuda.ejemplo)}
              </p>
            </div>
          )}

          {ayuda.nota && (
            <p className={styles.notaPie}>{conNegritas(ayuda.nota)}</p>
          )}
        </div>
      </Modal>
    </>
  );
};

export default AyudaBoton;
