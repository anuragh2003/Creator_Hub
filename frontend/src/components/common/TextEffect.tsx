import { motion, useReducedMotion } from "motion/react";

interface TextEffectProps {
  text: string;
  className?: string;
}

export default function TextEffect({ text, className = "" }: TextEffectProps) {
  const reduceMotion = useReducedMotion();
  const words = text.split(/\s+/).filter(Boolean);

  return (
    <span className={`text-effect ${className}`} role="text" aria-label={text}>
      {words.map((word, index) => (
        <motion.span
          key={`${word}-${index}`}
          aria-hidden="true"
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.48, delay: reduceMotion ? 0 : index * 0.075 }}
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}
