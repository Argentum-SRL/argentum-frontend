import { useEffect } from 'react';

/**
 * Actualiza el título de la pestaña del navegador ("<titulo> · Argentum")
 * y lo restaura al desmontar la pantalla.
 */
export function useTituloPagina(titulo?: string | null): void {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const anterior = document.title;
    const limpio = titulo?.trim();
    document.title = limpio ? `${limpio} · Argentum` : 'Argentum';
    return () => {
      document.title = anterior;
    };
  }, [titulo]);
}

export default useTituloPagina;
