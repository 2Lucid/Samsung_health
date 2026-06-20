import React from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useCountUp } from '../hooks/useCountUp.js';
import { fmtSigned } from '../lib/format.js';

/**
 * Gros chiffre télémétrie animé (count-up) + comparatif optionnel.
 */
export default function StatBig({
  value,
  decimals = 0,
  unit,
  label,
  delta, // %
  accent = 'lime',
  size = 'text-5xl',
  prefix = '',
}) {
  const animated = useCountUp(value ?? 0, { decimals });
  const accentClass =
    accent === 'cyan' ? 'text-cyan text-glow-cyan' : accent === 'magenta' ? 'text-magenta' : 'text-lime text-glow-lime';

  const positive = delta != null && delta >= 0;
  const display =
    value == null
      ? '—'
      : prefix + animated.toLocaleString('fr-FR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

  return (
    <div className="flex flex-col">
      <div className="flex items-baseline gap-2">
        <span className={`num font-bold leading-none ${size} ${accentClass}`}>{display}</span>
        {unit && <span className="num text-sm font-medium text-white/40">{unit}</span>}
      </div>
      <div className="mt-2 flex items-center gap-2">
        {label && <span className="label">{label}</span>}
        {delta != null && Number.isFinite(delta) && (
          <span
            className={`num flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
              positive ? 'bg-lime/10 text-lime' : 'bg-magenta/10 text-magenta'
            }`}
          >
            {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {fmtSigned(delta)}
          </span>
        )}
      </div>
    </div>
  );
}
