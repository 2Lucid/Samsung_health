import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';

/**
 * Carte glassmorphism du bento grid, avec :
 *  - entrée fade-up staggered
 *  - tilt 3D léger au survol + glow qui suit le curseur
 */
export default function BentoCard({
  children,
  className = '',
  span = '',
  index = 0,
  accent = 'lime', // lime | cyan | magenta
  interactive = true,
  title,
  icon: Icon,
  action,
}) {
  const ref = useRef(null);
  const [style, setStyle] = useState({});
  const [glow, setGlow] = useState({ x: 50, y: 50, on: false });

  const accentColor =
    accent === 'cyan' ? '0,229,255' : accent === 'magenta' ? '255,46,166' : '158,255,0';

  const onMove = (e) => {
    if (!interactive || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    const rx = (py - 0.5) * -6;
    const ry = (px - 0.5) * 6;
    setStyle({ transform: `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)` });
    setGlow({ x: px * 100, y: py * 100, on: true });
  };

  const onLeave = () => {
    setStyle({ transform: 'perspective(900px) rotateX(0) rotateY(0)' });
    setGlow((g) => ({ ...g, on: false }));
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.55, delay: Math.min(index * 0.05, 0.4), ease: [0.22, 1, 0.36, 1] }}
      style={style}
      className={`group relative glass shadow-card transition-transform duration-200 will-change-transform ${span} ${className}`}
    >
      {/* Glow qui suit le curseur */}
      <div
        className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300"
        style={{
          opacity: glow.on ? 1 : 0,
          background: `radial-gradient(420px circle at ${glow.x}% ${glow.y}%, rgba(${accentColor},0.10), transparent 45%)`,
        }}
      />
      {/* Bordure lumineuse au survol */}
      <div
        className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ boxShadow: `inset 0 0 0 1px rgba(${accentColor},0.22)` }}
      />

      <div className="relative z-10 flex h-full flex-col p-5">
        {(title || action) && (
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {Icon && (
                <Icon
                  className="h-4 w-4"
                  style={{ color: `rgb(${accentColor})` }}
                  strokeWidth={2.2}
                />
              )}
              {title && <h3 className="label">{title}</h3>}
            </div>
            {action}
          </div>
        )}
        {children}
      </div>
    </motion.div>
  );
}
