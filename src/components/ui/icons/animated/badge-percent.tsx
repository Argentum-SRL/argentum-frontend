import { forwardRef } from 'react';
import { motion, type Variants } from 'motion/react';
import { useParentHover, mergeRefs, buildIconSvgStyle } from '../core/use-parent-hover';
import type { IconProps } from '../core/types';
import { EASINGS } from '../motion/easings';

// Animación sutil del símbolo de porcentaje interno al hacer hover en el contenedor
const percentVariants: Variants = {
  normal: { rotate: 0 },
  animate: {
    rotate: [0, -10, 6, 0],
    transition: { duration: 0.45, ease: EASINGS.argentum },
  },
  reduced: { rotate: 0 },
};

export const BadgePercent = forwardRef<SVGSVGElement, IconProps>(
  ({ size = 24, strokeWidth = 2, className, isHovered, ...props }, ref) => {
    const { svgRef, controls, handleMouseEnter, handleMouseLeave, handleTouchStart, handleTouchEnd } =
      useParentHover({ isHovered });

    return (
      <motion.svg
        ref={mergeRefs(svgRef, ref)}
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        {...props}
        overflow={props.overflow ?? 'visible'}
        style={buildIconSvgStyle(props.style)}
      >
        <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" />
        <motion.g
          animate={controls}
          variants={percentVariants}
          style={{ transformOrigin: '12px 12px' }}
        >
          <path d="m15 9-6 6" />
          <path d="M9 9h.01" />
          <path d="M15 15h.01" />
        </motion.g>
      </motion.svg>
    );
  }
);

BadgePercent.displayName = 'BadgePercent';
export const BadgePercentIcon = BadgePercent;
