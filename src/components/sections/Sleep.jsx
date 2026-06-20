import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Moon, Clock, Gauge, Bed, Sparkle } from 'lucide-react';
import BentoCard from '../BentoCard.jsx';
import StatBig from '../StatBig.jsx';
import { GlowArea, GlowScatter } from '../charts.jsx';
import {
  sleepStats,
  sleepVsNextDayPerf,
  maxObservedHR,
  pearson,
} from '../../lib/stats.js';
import { fmtHour } from '../../lib/format.js';

export default function Sleep({ model }) {
  const { sleep, activities } = model;
  const stats = useMemo(() => sleepStats(sleep), [sleep]);
  const hrMax = useMemo(() => maxObservedHR(activities), [activities]);
  const vsPerf = useMemo(() => sleepVsNextDayPerf(sleep, activities, hrMax), [sleep, activities, hrMax]);
  const r = useMemo(() => pearson(vsPerf.map((p) => [p.sleep, p.load])), [vsPerf]);

  const durSeries = useMemo(
    () =>
      sleep
        .filter((s) => s.durationH != null)
        .slice(-60)
        .map((s) => ({ date: s.date, h: +s.durationH.toFixed(1) })),
    [sleep],
  );

  const stageTotals = useMemo(() => {
    if (!stats?.hasStages) return null;
    const acc = { deep: 0, rem: 0, light: 0, awake: 0 };
    let n = 0;
    for (const s of sleep) {
      if (s.deep == null && s.rem == null && s.light == null) continue;
      acc.deep += s.deep || 0;
      acc.rem += s.rem || 0;
      acc.light += s.light || 0;
      acc.awake += s.awake || 0;
      n += 1;
    }
    if (!n) return null;
    return [
      { name: 'Profond', min: acc.deep / n, color: '#9EFF00' },
      { name: 'Paradoxal', min: acc.rem / n, color: '#00E5FF' },
      { name: 'Léger', min: acc.light / n, color: '#5b6bff' },
      { name: 'Éveil', min: acc.awake / n, color: '#FF2EA6' },
    ];
  }, [sleep, stats]);

  if (!stats) {
    return (
      <EmptySection
        title="Sommeil & récup"
        text="Aucune donnée de sommeil dans cet import. La carte s'affichera dès que des nuits seront présentes."
      />
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <div className="label mb-1">Sommeil & récup</div>
        <h2 className="font-display text-3xl font-bold tracking-tight">Récupération</h2>
      </header>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <BentoCard index={0} title="Durée moyenne" icon={Clock} accent="cyan">
          <StatBig value={stats.avgDuration} decimals={1} unit="h" accent="cyan" />
        </BentoCard>
        {stats.avgEfficiency != null && (
          <BentoCard index={1} title="Efficacité" icon={Gauge} accent="lime">
            <StatBig value={stats.avgEfficiency} unit="%" />
          </BentoCard>
        )}
        {stats.regularity != null && (
          <BentoCard index={2} title="Régularité coucher" icon={Bed} accent="magenta">
            <StatBig value={stats.regularity} decimals={1} unit="h écart" accent="magenta" />
          </BentoCard>
        )}
        <BentoCard index={3} title="Nuits suivies" icon={Moon} accent="cyan">
          <StatBig value={stats.nights} accent="cyan" />
        </BentoCard>

        <BentoCard index={4} title="Durée de sommeil (60 nuits)" icon={Moon} accent="cyan" span="col-span-2 lg:col-span-2" interactive={false}>
          <GlowArea data={durSeries} x="date" y="h" accent="cyan" unit="h" height={190} yDomain={[0, 'auto']} />
        </BentoCard>

        {stageTotals ? (
          <BentoCard index={5} title="Stades de sommeil (moy/nuit)" icon={Sparkle} accent="lime" span="col-span-2" interactive={false}>
            <StageBars stages={stageTotals} />
          </BentoCard>
        ) : (
          <BentoCard index={5} title="Stades de sommeil" icon={Sparkle} accent="lime" span="col-span-2" interactive={false}>
            <p className="text-sm text-white/40">Détail des stades non disponible dans cet import.</p>
          </BentoCard>
        )}

        {/* Croisement sommeil -> perf du lendemain */}
        <BentoCard index={6} title="Sommeil ↔ perf du lendemain" icon={Sparkle} accent="magenta" span="col-span-2 lg:col-span-4" interactive={false}>
          {vsPerf.length >= 3 ? (
            <>
              <GlowScatter
                data={vsPerf}
                x="sleep"
                y="load"
                xName="Sommeil (h)"
                yName="Charge"
                accent="magenta"
                height={230}
                formatter={(v, name) => (name === 'Sommeil (h)' ? `${v} h` : `${v}`)}
              />
              <p className="mt-2 num text-[11px] text-white/40">
                Corrélation r = <span className="text-magenta">{r ?? '—'}</span> entre la durée de sommeil et la charge d'entraînement du lendemain.
              </p>
            </>
          ) : (
            <p className="text-sm text-white/40">Pas assez de nuits suivies d'une séance pour ce croisement.</p>
          )}
        </BentoCard>
      </div>
    </div>
  );
}

function StageBars({ stages }) {
  const total = stages.reduce((s, x) => s + x.min, 0) || 1;
  return (
    <div className="space-y-3">
      <div className="flex h-4 w-full overflow-hidden rounded-full">
        {stages.map((s, i) => (
          <motion.div
            key={s.name}
            initial={{ width: 0 }}
            animate={{ width: `${(s.min / total) * 100}%` }}
            transition={{ duration: 0.8, delay: i * 0.08 }}
            style={{ background: s.color }}
            title={s.name}
          />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stages.map((s) => (
          <div key={s.name} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
            <div>
              <div className="num text-sm font-semibold">{Math.round(s.min)}min</div>
              <div className="label">{s.name}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptySection({ title, text }) {
  return (
    <div className="space-y-6">
      <header>
        <div className="label mb-1">{title}</div>
        <h2 className="font-display text-3xl font-bold tracking-tight">{title}</h2>
      </header>
      <div className="glass p-8 text-center text-white/40">{text}</div>
    </div>
  );
}
