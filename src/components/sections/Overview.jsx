import React, { useMemo, useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Flame,
  Route,
  Timer,
  Dumbbell,
  CalendarDays,
  Trophy,
  TrendingUp,
} from 'lucide-react';
import BentoCard from '../BentoCard.jsx';
import StatBig from '../StatBig.jsx';
import Heatmap from '../Heatmap.jsx';
import { GlowBars } from '../charts.jsx';
import {
  periodTotals,
  bySport,
  activityHeatmap,
  personalRecords,
  weeklyVolume,
} from '../../lib/stats.js';
import {
  fmtKm,
  fmtDuration,
  fmtNum,
  fmtDate,
  fmtPace,
  SPORT_ICONS,
} from '../../lib/format.js';

const PERIODS = ['7j', '30j', 'année', 'all-time'];

export default function Overview({ model }) {
  const [period, setPeriod] = useState('30j');
  const { activities } = model;

  const totals = useMemo(() => periodTotals(activities, period), [activities, period]);
  const sports = useMemo(() => bySport(activities, period), [activities, period]);
  const heat = useMemo(() => activityHeatmap(activities), [activities]);
  const records = useMemo(() => personalRecords(activities), [activities]);
  const weekly = useMemo(() => weeklyVolume(activities, 14), [activities]);

  const cur = totals.current;
  const delta = totals.delta;

  return (
    <div className="space-y-6">
      {/* HERO */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="label mb-1">Vue d'ensemble</div>
          <h2 className="font-display text-3xl font-bold tracking-tight">Tableau de bord</h2>
          {model.meta?.range && (
            <p className="num mt-1 text-xs text-white/40">
              {fmtDate(model.meta.range.from)} → {fmtDate(model.meta.range.to)}
            </p>
          )}
        </div>
        <PeriodToggle period={period} setPeriod={setPeriod} />
      </div>

      {/* Bento grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <BentoCard index={0} title="Distance" icon={Route} accent="lime">
          <StatBig value={cur.distanceKm} decimals={cur.distanceKm < 100 ? 1 : 0} unit="km" delta={delta?.distanceKm} />
        </BentoCard>
        <BentoCard index={1} title="Temps" icon={Timer} accent="cyan">
          <StatBig value={cur.durationMin / 60} decimals={1} unit="h" delta={delta?.durationMin} accent="cyan" />
        </BentoCard>
        <BentoCard index={2} title="Calories" icon={Flame} accent="magenta">
          <StatBig value={cur.calories} unit="kcal" delta={delta?.calories} accent="magenta" />
        </BentoCard>
        <BentoCard index={3} title="Séances" icon={Dumbbell} accent="lime">
          <StatBig value={cur.sessions} delta={delta?.sessions} />
        </BentoCard>

        {/* Heatmap large */}
        <BentoCard index={4} title="Jours actifs" icon={CalendarDays} accent="lime" span="col-span-2 lg:col-span-3" interactive={false}>
          <Heatmap data={heat} />
        </BentoCard>

        {/* Répartition par sport */}
        <BentoCard index={5} title="Par sport" icon={TrendingUp} accent="cyan" span="col-span-2 lg:col-span-1" interactive={false}>
          <SportBreakdown sports={sports} />
        </BentoCard>

        {/* Volume hebdo */}
        <BentoCard index={6} title="Volume hebdo (14 sem.)" icon={Route} accent="cyan" span="col-span-2" interactive={false}>
          <GlowBars data={weekly} x="label" y="distanceKm" accent="cyan" unit="km" formatter={(v) => fmtKm(v)} />
        </BentoCard>

        {/* Records */}
        <Records records={records} />
      </div>
    </div>
  );
}

function PeriodToggle({ period, setPeriod }) {
  return (
    <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1">
      {PERIODS.map((p) => (
        <button
          key={p}
          onClick={() => setPeriod(p)}
          className={`num relative rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            period === p ? 'text-void-900' : 'text-white/50 hover:text-white/80'
          }`}
        >
          {period === p && (
            <motion.span
              layoutId="period-pill"
              className="absolute inset-0 rounded-lg bg-lime"
              transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            />
          )}
          <span className="relative z-10">{p}</span>
        </button>
      ))}
    </div>
  );
}

function SportBreakdown({ sports }) {
  if (!sports.length) return <p className="text-sm text-white/40">Aucune séance sur la période.</p>;
  const max = Math.max(...sports.map((s) => s.durationMin)) || 1;
  return (
    <div className="space-y-3">
      {sports.slice(0, 6).map((s, i) => (
        <div key={s.sport}>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-white/80">
              <span>{SPORT_ICONS[s.slug] || '⚡'}</span>
              {s.sport}
            </span>
            <span className="num text-white/50">{s.sessions}× · {fmtDuration(s.durationMin)}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(s.durationMin / max) * 100}%` }}
              transition={{ duration: 0.8, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full bg-gradient-to-r from-cyan to-lime"
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Records({ records }) {
  const firedRef = useRef(false);

  // Confettis/pulse quand des records sont affichés (1 fois)
  useEffect(() => {
    if (records.length && !firedRef.current) {
      firedRef.current = true;
      const t = setTimeout(() => {
        confetti({
          particleCount: 70,
          spread: 65,
          origin: { y: 0.7 },
          colors: ['#9EFF00', '#00E5FF', '#FF2EA6'],
          disableForReducedMotion: true,
        });
      }, 600);
      return () => clearTimeout(t);
    }
  }, [records.length]);

  if (!records.length) return null;

  return (
    <BentoCard index={7} title="Records perso" icon={Trophy} accent="magenta" span="col-span-2 lg:col-span-2" interactive={false}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {records.map((r, i) => (
          <motion.div
            key={r.key}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 + i * 0.07 }}
            className="relative overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.03] p-3"
          >
            <span className="absolute right-2 top-2 flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-magenta opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-magenta" />
            </span>
            <div className="num text-xl font-bold text-magenta">
              {r.pace ? fmtPace(r.value) : fmtNum(r.value, r.value < 100 && !Number.isInteger(r.value) ? 1 : 0)}
              <span className="ml-1 text-[10px] font-medium text-white/40">{r.unit}</span>
            </div>
            <div className="mt-1 text-[11px] text-white/55">{r.label}</div>
            <div className="text-[10px] text-white/30">{r.sport}{r.ts ? ` · ${fmtDate(r.ts)}` : ''}</div>
          </motion.div>
        ))}
      </div>
    </BentoCard>
  );
}
