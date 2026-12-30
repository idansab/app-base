import React from 'react';
import { motion, useIsPresent, useReducedMotion } from 'motion/react';

/**
 * The dark layer and the window of a popup. Both fade in and out like the location picker.
 * The closing animation needs an <AnimatePresence> around the place that shows or hides the popup.
 */
export function PopupBackdrop({ children, ...props }) {
  // while fading out it must not catch clicks (or a second press on its own buttons)
  const isPresent = useIsPresent();
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      style={{ pointerEvents: isPresent ? undefined : 'none' }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function PopupPanel({ as = 'div', children, ...props }) {
  const still = useReducedMotion();
  const Tag = motion[as];
  return (
    <Tag
      initial={{ opacity: 0, scale: still ? 1 : 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: still ? 1 : 0.92, transition: { duration: 0.25, ease: 'easeIn' } }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      {...props}
    >
      {children}
    </Tag>
  );
}
