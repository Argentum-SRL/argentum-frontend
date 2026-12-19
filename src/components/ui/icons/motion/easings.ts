export const EASINGS = {
  /** Curva principal de Argentum, alineada a --ease-out en tokens.css */
  argentum: [0.16, 1, 0.3, 1] as const,
  /** Deslizamiento de elementos en pantalla, alineado a --ease-move */
  move: [0.2, 0.8, 0.2, 1] as const,
  mechanical: [0.4, 0, 0.2, 1] as const,
  gentle: [0.25, 0.1, 0.25, 1] as const,
  spring: {
    type: 'spring' as const,
    stiffness: 300,
    damping: 20,
  },
  softSpring: {
    type: 'spring' as const,
    stiffness: 220,
    damping: 24,
  },
  snappySpring: {
    type: 'spring' as const,
    stiffness: 400,
    damping: 26,
  },
} as const;

/** Duraciones base canónicas del sistema de íconos (0.15s–0.28s, sin rebote) */
export const ICON_DURATIONS = {
  fast: 0.15,
  base: 0.22,
  sheet: 0.28,
} as const;
