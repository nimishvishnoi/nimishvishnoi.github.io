/**
 * Card Component
 */
import React from 'react';
import { motion } from 'framer-motion';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  delay?: number;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  hover = true,
  delay = 0,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay }}
      viewport={{ once: true }}
      whileHover={hover ? { translateY: -4 } : undefined}
      className={`surface-card min-w-0 w-full max-w-full overflow-hidden rounded-[1.4rem] p-5 sm:p-7 ${className}`}
    >
      {children}
    </motion.div>
  );
};
