import { forwardRef } from 'react';
import { motion, type Variants } from 'motion/react';
import { useParentHover, mergeRefs, buildIconSvgStyle } from '../core/use-parent-hover';
import type { IconProps } from '../core/types';
import { EASINGS } from '../motion/easings';

const drawerVariants: Variants = {
  normal: { y: 0 },
  animate: {
    y: [0, 2, 0],
    transition: { duration: 0.4, ease: EASINGS.argentum },
  },
  reduced: { y: 0 },
};

export const Archive = forwardRef<SVGSVGElement, IconProps>(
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
        className={className}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        {...props}
        overflow={props.overflow ?? 'visible'}
        style={buildIconSvgStyle(props.style)}
      >
        <rect width="20" height="5" x="2" y="3" rx="1" />
        <path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8" />
        <motion.path
          d="M10 12h4"
          animate={controls}
          variants={drawerVariants}
        />
      </motion.svg>
    );
  }
);

Archive.displayName = 'Archive';
export const ArchiveIcon = Archive;
