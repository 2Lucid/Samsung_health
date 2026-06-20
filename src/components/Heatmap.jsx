import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { fmtDate } from '../lib/format.js';

/**
 * Heatmap calendrier façon contributions GitHub.
 * cells: {date, ts, value, dow}[] (1 an), max: number
 */
export default function Heatmap({ data }) {
  const [hover, setHover] = useState(null);
  if (!data?.cells?.length) return null;

  // Regroupe en colonnes de semaine
  const cells = data.cells;
  const weeks = [];
  let week = new Array(cells[0].dow === 0 ? 6 : cells[0].dow - 1).fill(null);
  for (const c of cells) {
    const dow = (c.dow + 6) % 7; // lundi=0
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
    while (week.length < dow) week.push(null);
    week[dow] = c;
  }
  if (week.length) weeks.push(week);

  const level = (v) => {
    if (!v) return 0;
    const r = v / (data.max || 1);
    if (r > 0.66) return 4;
    if (r > 0.4) return 3;
    if (r > 0.15) return 2;
    return 1;
  };
  const colors = ['rgba(255,255,255,0.04)', 'rgba(158,255,0,0.25)', 'rgba(158,255,0,0.45)', 'rgba(158,255,0,0.7)', 'rgba(158,255,0,1)'];

  return (
    <div className="relative">
      <div className="flex gap-[3px] overflow-x-auto pb-1">
        {weeks.map((w, wi) => (
          <div key={wi} className="flex flex-col gap-[3px]">
            {Array.from({ length: 7 }).map((_, di) => {
              const c = w[di];
              const lv = c ? level(c.value) : 0;
              return (
                <motion.div
                  key={di}
                  initial={{ opacity: 0, scale: 0.4 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: Math.min(wi * 0.006, 0.5), duration: 0.25 }}
                  onMouseEnter={() => c && setHover(c)}
                  onMouseLeave={() => setHover(null)}
                  className="h-[11px] w-[11px] rounded-[3px]"
                  style={{
                    backgroundColor: c ? colors[lv] : 'transparent',
                    boxShadow: lv >= 3 ? '0 0 8px rgba(158,255,0,0.4)' : 'none',
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <div className="label">365 derniers jours</div>
        <div className="flex items-center gap-1.5">
          <span className="label">moins</span>
          {colors.map((c, i) => (
            <span key={i} className="h-[10px] w-[10px] rounded-[3px]" style={{ backgroundColor: c }} />
          ))}
          <span className="label">plus</span>
        </div>
      </div>
      {hover && (
        <div className="num mt-2 text-xs text-white/70">
          {fmtDate(hover.ts)} — {Math.round(hover.value)} min d'activité
        </div>
      )}
    </div>
  );
}
