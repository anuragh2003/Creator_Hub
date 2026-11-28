import { motion, useReducedMotion } from "motion/react";
import type { PointerEvent, ReactNode } from "react";

interface MagicCardProps {
  children: ReactNode;
  className?: string;
}

export default function MagicCard({ children, className = "" }: MagicCardProps) {
  const reduceMotion = useReducedMotion();

  const moveHighlight = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--magic-x", `${event.clientX - bounds.left}px`);
    event.currentTarget.style.setProperty("--magic-y", `${event.clientY - bounds.top}px`);
  };

  return (
    <motion.div
      className={`magic-card ${className}`}
      onPointerMove={moveHighlight}
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={reduceMotion ? undefined : { y: -3 }}
      transition={{ duration: reduceMotion ? 0 : 0.24 }}
    >
      <span className="magic-card-glow" aria-hidden="true" />
      {children}
    </motion.div>
  );
}
