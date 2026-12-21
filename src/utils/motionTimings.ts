/**
 * Constantes numéricas de duración (en ms) sincronizadas con la escala de
 * tokens CSS de movimiento en `src/styles/tokens.css`.
 * Usarlas en hooks y temporizadores JS (`useAnimatedPresence`, `AuthProvider`,
 * colapsos de filas, etc.) para evitar números mágicos desfasados.
 */

/** Cierre de popovers y menús (`--motion-popover-exit: 130ms`). */
export const POPOVER_EXIT_MS = 130

/** Cierre de modal desktop / bottom sheet móvil (`--motion-content: 200ms`). */
export const MODAL_EXIT_MS = 200

/** Salida del shell al cerrar sesión (`--motion-base: 220ms`). */
export const LOGOUT_EXIT_MS = 220

/** Entrada/salida del banner SinConexion (`--motion-base: 220ms`). */
export const BANNER_EXIT_MS = 220

/** Colapso de fila al eliminar elementos de una lista (`--motion-base: 220ms`). */
export const DISMISS_ROW_MS = 220
