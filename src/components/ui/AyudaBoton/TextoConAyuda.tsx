import React from 'react';
import { AyudaBoton, type AyudaBotonProps } from './AyudaBoton';
import { partirUltimaPalabra } from './partirUltimaPalabra';
import styles from './AyudaBoton.module.css';

export interface TextoConAyudaProps extends AyudaBotonProps {
  texto: string;
  permitirSaltoBoton?: boolean;
}

/**
 * Muestra un texto con su botón de ayuda pegado a la última palabra para evitar
 * que el botón quede solo en un renglón.
 */
export const TextoConAyuda: React.FC<TextoConAyudaProps> = ({
  texto,
  ayuda,
  permitirSaltoBoton = false,
  ...rest
}) => {
  const [inicio, ultima] = partirUltimaPalabra(texto);

  if (permitirSaltoBoton) {
    return (
      <>
        {inicio}
        {ultima && (
          <>
            <span className={styles.ultimaPalabraGrupo}>{ultima}</span>{' '}
          </>
        )}
        <AyudaBoton ayuda={ayuda} {...rest} />
      </>
    );
  }

  return (
    <>
      {inicio}
      <span className={styles.ultimaPalabraGrupo}>
        {ultima ? `${ultima} ` : ''}
        <AyudaBoton ayuda={ayuda} {...rest} />
      </span>
    </>
  );
};

export default TextoConAyuda;
