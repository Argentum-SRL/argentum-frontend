import { createContext, useContext } from 'react'

// Permite abrir el panel de avisos desde cualquier pantalla dentro de AppLayout.
export const PanelNotificacionesContext = createContext<() => void>(() => {})

export function useAbrirPanelNotificaciones(): () => void {
  return useContext(PanelNotificacionesContext)
}
