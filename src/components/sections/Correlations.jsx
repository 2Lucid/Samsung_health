import React, { useMemo } from 'react';
import { Scale, HeartPulse, MoonStar, Link2 } from 'lucide-react';
import BentoCard from '../BentoCard.jsx';
import { GlowScatter } from '../charts.jsx';
import {
  weightVsPerf,
  maxObservedHR,
  pearson,
  sessionLoad,
} from '../../lib/stats.js';
import { dayKey } from '../../lib/model.js';

export default function Correlations({ model }) {
  const { weight, activities, restingHR, sleep } = model;
  const hrMax = useMemo(() => maxObservedHR(activities), [activities]);

  const wp = useMemo(() => weightVsPerf(weight, activities, hrMax), [weight, activities, hrMax]);

  // FC repos (jour) ↔ charge des 3 jours précédents
  const rhrLoad = useMemo(() => {
    const dailyLoad = new Map();
    for (const a of activities) {
      const k = dayKey(new Date(a.start));
      dailyLoad.set(k, (dailyLoad.get(k) || 0) + sessionLoad(a, hrMax));
    }
    const points = [];
    for (const r of restingHR) {
      // charge cumulée des 3 jours précédant la mesure
      let load = 0;
      for (let d = 1; d <= 3; d++) {
        const k = dayKey(new Date(r.ts - d * 86400000));
        load += dailyLoad.get(k) || 0;
      }
      if (load > 0) points.push({ load: Math.round(load), rhr: r.resting });
    }
    return { points, r: pearson(points.map((p) => [p.load, p.rhr])) };
  }, [restingHR, activities, hrMax]);

  // Sommeil (nuit) ↔ allure de la course du lendemain
  const sleepPace = useMemo(() => {
    const runsByDay = new Map();
    for (const a of activities) {
      if (a.slug !== 'run' || !a.paceMinPerKm || a.distanceKm < 1) continue;
      runsByDay.set(dayKey(new Date(a.start)), a.paceMinPerKm);
    }
    const points = [];
    for (const s of sleep) {
      if (!s.durationH) continue;
      const next = dayKey(new Date(s.start + 2 * 86400000)); // lendemain approx
      const pace = runsByDay.get(next) || runsByDay.get(dayKey(new Date(s.start + 86400000)));
      if (pace) points.push({ sleep: +s.durationH.toFixed(1), pace: +pace.toFixed(2) });
    }
    return { points, r: pearson(points.map((p) => [p.sleep, p.pace])) };
  }, [sleep, activities]);

  const cards = [
    {
      title: 'Poids ↔ charge',
      icon: Scale,
      accent: 'lime',
      data: wp.points,
      x: 'weight',
      y: 'load',
      xName: 'Poids (kg)',
      yName: 'Charge',
      r: wp.r,
      desc: 'Le poids influence-t-il ta charge d\'entraînement ?',
    },
    {
      title: 'FC de repos ↔ charge récente',
      icon: HeartPulse,
      accent: 'cyan',
      data: rhrLoad.points,
      x: 'load',
      y: 'rhr',
      xName: 'Charge 3j',
      yName: 'FC repos (bpm)',
      r: rhrLoad.r,
      desc: 'Une charge élevée fait-elle monter ta FC de repos (fatigue) ?',
    },
    {
      title: 'Sommeil ↔ allure',
      icon: MoonStar,
      accent: 'magenta',
      data: sleepPace.points,
      x: 'sleep',
      y: 'pace',
      xName: 'Sommeil (h)',
      yName: 'Allure (min/km)',
      r: sleepPace.r,
      desc: 'Mieux dormir = courir plus vite (allure plus basse) ?',
    },
  ];

  return (
    <div className="space-y-6">
      <header>
        <div className="label mb-1">Matériel & corrélations</div>
        <h2 className="font-display text-3xl font-bold tracking-tight">Corrélations</h2>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {cards.map((c, i) => (
          <BentoCard key={c.title} index={i} title={c.title} icon={c.icon} accent={c.accent} interactive={false}>
            {c.data.length >= 3 ? (
              <>
                <GlowScatter
                  data={c.data}
                  x={c.x}
                  y={c.y}
                  xName={c.xName}
                  yName={c.yName}
                  accent={c.accent}
                  height={220}
                />
                <CorrReadout r={c.r} accent={c.accent} desc={c.desc} />
              </>
            ) : (
              <p className="text-sm text-white/40">
                Pas assez de points de données pour cette corrélation ({c.desc})
              </p>
            )}
          </BentoCard>
        ))}

        <BentoCard index={3} title="Comment lire" icon={Link2} accent="cyan" interactive={false}>
          <div className="space-y-2 text-sm text-white/55">
            <p>
              <span className="num text-lime">r</span> est le coefficient de corrélation de Pearson, entre −1 et +1.
            </p>
            <ul className="space-y-1 text-xs text-white/45">
              <li>· |r| &gt; 0.5 : corrélation forte</li>
              <li>· 0.3 &lt; |r| &lt; 0.5 : corrélation modérée</li>
              <li>· |r| &lt; 0.3 : corrélation faible / bruit</li>
            </ul>
            <p className="text-xs text-white/40">
              Corrélation ≠ causalité. Ces graphes sont des pistes, pas des verdicts.
            </p>
          </div>
        </BentoCard>
      </div>
    </div>
  );
}

function CorrReadout({ r, accent, desc }) {
  const strength =
    r == null ? 'indéterminée' :
    Math.abs(r) > 0.5 ? 'forte' :
    Math.abs(r) > 0.3 ? 'modérée' : 'faible';
  const color = accent === 'cyan' ? 'text-cyan' : accent === 'magenta' ? 'text-magenta' : 'text-lime';
  return (
    <div className="mt-2">
      <p className="num text-[11px] text-white/40">
        r = <span className={color}>{r ?? '—'}</span> · corrélation {strength}
      </p>
      <p className="mt-0.5 text-[11px] text-white/35">{desc}</p>
    </div>
  );
}
