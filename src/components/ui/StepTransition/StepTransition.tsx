import React from 'react'
import styles from './StepTransition.module.css'

export type StepTransitionDirection = 'forward' | 'backward'

export interface StepTransitionProps extends React.HTMLAttributes<HTMLDivElement> {
  stepKey: string | number
  direction?: StepTransitionDirection
  children: React.ReactNode
}

/**
 * Primitiva única de transición direccional para pasos de wizards, modales multi-paso y onboarding.
 * Anima el cambio de paso sin fijar alturas ni min-height artificiales.
 */
export const StepTransition: React.FC<StepTransitionProps> = ({
  stepKey,
  direction = 'forward',
  className,
  children,
  ...rest
}) => {
  return (
    <div
      key={stepKey}
      data-direction={direction}
      className={[styles.step, className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </div>
  )
}

export default StepTransition
