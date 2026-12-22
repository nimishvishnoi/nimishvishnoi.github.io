/**
 * SectionTitle Component
 */
import React from 'react';
import { motion } from 'framer-motion';

interface SectionTitleProps {
  title: string;
  subtitle?: string;
  centered?: boolean;
  eyebrow?: string;
}

export const SectionTitle: React.FC<SectionTitleProps> = ({
  title,
  subtitle,
  centered = false,
  eyebrow,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      viewport={{ once: true }}
      className={`mb-10 sm:mb-12 ${centered ? 'text-center' : ''}`}
    >
      {eyebrow && <p className="section-eyebrow mb-3">{eyebrow}</p>}
      <h2 className="section-heading mb-4 font-[Raleway] text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
        {title}
      </h2>
      {subtitle && (
        <p
          className={`section-subtitle max-w-2xl text-sm sm:text-base md:text-lg ${centered ? 'mx-auto' : ''}`}
        >
          {subtitle}
        </p>
      )}
    </motion.div>
  );
};
