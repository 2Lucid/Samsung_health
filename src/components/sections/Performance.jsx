import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Gauge, HeartPulse, Activity, GitCompareArrows, Layers, AlertTriangle } from 'lucide-react';
import BentoCard from '../BentoCard.jsx';
import StatBig from '../StatBig.jsx';
import { GlowArea, MultiLine } from '../charts.jsx';
import {
  trainingLoad,
  restingHRTrend,
  zoneDistribution,
  maxObservedHR,
  HR_ZONES,
} from '../../lib/stats.js';
import { extractHRSeries } from '../../lib/model.js';
import { fmtDate, fmtKm, fmtDuration, fmtPace, SPORT_ICONS } from '../../lib/format.js';

export default function Performance({ model }) {
  const { activities, restingHR, jsons } = model;
  const hrMax = useMemo(() => maxObservedHR(activities), [activities]);
  const load = useMemo(() => trainingLoad(activities), [activities]);
  const rhr = useMemo(() => restingHRTrend(restingHR), [restingHR]);
  const hrGetter = useMemo(() => (a) => extractHRSeries(a, jsons), [jsons]);
  const zones = useMemo(() => zoneDistribution(activities, hrGetter, hrMax), [activities, hrGetter, hrMax]);

  const recent = useMemo(() => [...activities].reverse().slice(0, 60), [activities]);
  const [selA, setSelA] = useState(recent[0]?.id);
  const [selB, setSelB] = useState(recent[1]?.id);

  return (
    <div className="space-y-6">
      <header>
        <div className="label mb-1">Analyse de perf</div>
        <h2 className="font-display text-3xl font-bold tracking-tight">Performance & charge</h2>
      </header>

      {/* Charge d'entraînement */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {load.current ? (
          <>
            <BentoCard index={0} title="Forme (CTL)" icon={Activity} accent="lime">
              <StatBig value={load.current.ctl} decimals={0} />
            </BentoCard>
            <BentoCard index={1} title="Fatigue (ATL)" icon={Gauge} accent="orange">
              <StatBig value={load.current.atl} decimals={0} accent="magenta" />
            </BentoCard>
            <BentoCard index={2} title="Fraîcheur (TSB)" icon={HeartPulse} accent="cyan">
              <StatBig value={load.current.tsb} decimals={0} accent="cyan" />
            </BentoCard>
            <AcwrCard index={3} acwr={load.current.acwr} status={load.current.status} />
          </>
        ) : (
          <BentoCard index={0} span="col-span-2 lg:col-span-4">
            <p className="text-sm text-white/40">Pas assez de données de séances pour calculer la charge.</p>
          </BentoCard>
        )}

        {load.series.length > 1 && (
          <BentoCard index={4} title="Forme / Fatigue / Fraîcheur (CTL·ATL·TSB)" icon={Layers} accent="lime" span="col-span-2 lg:col-span-4" interactive={false}>
            <MultiLine
              data={load.series}
              x="date"
              refZero
              series={[
                { key: 'ctl', name: 'Forme', accent: 'lime' },
                { key: 'atl', name: 'Fatigue', accent: 'orange' },
                { key: 'tsb', name: 'Fraîcheur', accent: 'cyan' },
              ]}
              height={240}
            />
            <p className="mt-2 text-[11px] text-white/35">
              CTL = forme accumulée (42j) · ATL = fatigue récente (7j) · TSB = fraîcheur (CTL−ATL). TSB positif = frais ; négatif = fatigué.
            </p>
          </BentoCard>
        )}

        {/* Zones de FC */}
        <BentoCard index={5} title="Temps par zone de FC" icon={HeartPulse} accent="magenta" span="col-span-2" interactive={false}>
          <ZoneBars zones={zones} />
        </BentoCard>

        {/* FC de repos */}
        <BentoCard index={6} title="FC de repos (proxy récup)" icon={HeartPulse} accent="cyan" span="col-span-2" interactive={false}>
          {rhr.series.length > 1 ? (
            <>
              <GlowArea data={rhr.series} x="date" y="resting" accent="cyan" unit="bpm" height={170} />
              {rhr.trend && (
                <p className="mt-2 num text-[11px] text-white/40">
                  {Math.round(rhr.trend.early)} → {Math.round(rhr.trend.late)} bpm ·{' '}
                  <span className={rhr.trend.delta <= 0 ? 'text-lime' : 'text-orange'}>
                    {rhr.trend.delta <= 0 ? '↓ récup en hausse' : '↑ fatigue possible'}
                  </span>
                </p>
              )}
            </>
          ) : (
            <p className="text-sm text-white/40">Pas de données de FC de repos.</p>
          )}
        </BentoCard>
      </div>

      {/* Comparaison de 2 séances */}
      <CompareSessions
        recent={recent}
        selA={selA}
        selB={selB}
        setSelA={setSelA}
        setSelB={setSelB}
        hrGetter={hrGetter}
      />
    </div>
  );
}

function AcwrCard({ index, acwr, status }) {
  const tone =
    status.tone === 'lime' ? 'lime' : status.tone === 'orange' ? 'magenta' : status.tone === 'magenta' ? 'magenta' : 'cyan';
  return (
    <BentoCard index={index} title="Ratio aigu:chronique" icon={AlertTriangle} accent={tone}>
      <StatBig value={acwr} decimals={2} accent={tone} />
      <div className={`mt-2 inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
        status.level === 'optimal' ? 'bg-lime/10 text-lime' :
        status.level === 'risque' ? 'bg-magenta/10 text-magenta' :
        status.level === 'vigilance' ? 'bg-orange/10 text-orange' : 'bg-cyan/10 text-cyan'
      }`}>
        {status.label}
      </div>
    </BentoCard>
  );
}

function ZoneBars({ zones }) {
  const hasData = zones.some((z) => z.minutes > 0);
  if (!hasData) return <p className="text-sm text-white/40">Pas de données de FC en séance.</p>;
  const max = Math.max(...zones.map((z) => z.minutes)) || 1;
  return (
    <div className="space-y-2.5">
      {zones.map((z, i) => (
        <div key={z.z}>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: z.color }} />
              <span className="text-white/75">{z.name}</span>
            </span>
            <span className="num text-white/50">{Math.round(z.minutes)} min · {z.pct}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/5">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(z.minutes / max) * 100}%` }}
              transition={{ duration: 0.8, delay: i * 0.06 }}
              className="h-full rounded-full"
              style={{ background: z.color, boxShadow: `0 0 10px ${z.color}66` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function CompareSessions({ recent, selA, selB, setSelA, setSelB, hrGetter }) {
  const a = recent.find((x) => x.id === selA);
  const b = recent.find((x) => x.id === selB);

  // Construit une série FC normalisée (0..100% du temps) pour superposer 2 séances
  const data = useMemo(() => {
    const sa = a ? hrGetter(a) : [];
    const sb = b ? hrGetter(b) : [];
    if (!sa.length && !sb.length) return [];
    const N = 50;
    const resample = (s) => {
      if (!s.length) return new Array(N).fill(null);
      const t0 = s[0].t, t1 = s[s.length - 1].t || t0 + 1;
      const out = [];
      for (let i = 0; i < N; i++) {
        const target = t0 + ((t1 - t0) * i) / (N - 1);
        let nearest = s[0];
        for (const p of s) if (Math.abs(p.t - target) < Math.abs(nearest.t - target)) nearest = p;
        out.push(nearest.hr);
      }
      return out;
    };
    const ra = resample(sa), rb = resample(sb);
    return Array.from({ length: N }, (_, i) => ({
      pct: `${Math.round((i / (N - 1)) * 100)}%`,
      A: ra[i],
      B: rb[i],
    }));
  }, [a, b, hrGetter]);

  return (
    <BentoCard title="Comparer 2 séances" icon={GitCompareArrows} accent="lime" interactive={false}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SessionPicker label="Séance A" recent={recent} value={selA} onChange={setSelA} accent="lime" />
        <SessionPicker label="Séance B" recent={recent} value={selB} onChange={setSelB} accent="cyan" />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <SessionStats a={a} accent="lime" />
        <SessionStats a={b} accent="cyan" />
      </div>

      {data.length > 0 && data.some((d) => d.A != null || d.B != null) ? (
        <div className="mt-4">
          <div className="label mb-2">FC superposée (temps normalisé)</div>
          <MultiLine
            data={data}
            x="pct"
            series={[
              { key: 'A', name: 'A', accent: 'lime' },
              { key: 'B', name: 'B', accent: 'cyan' },
            ]}
            height={200}
            formatter={(v) => (v != null ? `${v} bpm` : '—')}
          />
        </div>
      ) : (
        <p className="mt-4 text-[11px] text-white/35">
          Courbes FC intra-séance indisponibles pour ces séances (dossier <span className="num">jsons/</span> absent ou non lié).
        </p>
      )}
    </BentoCard>
  );
}

function SessionPicker({ label, recent, value, onChange, accent }) {
  return (
    <div>
      <div className="label mb-1">{label}</div>
      <select
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        className={`num w-full rounded-lg border border-white/10 bg-void-700 px-3 py-2 text-sm text-white outline-none focus:border-${accent}`}
      >
        {recent.map((s) => (
          <option key={s.id} value={s.id}>
            {SPORT_ICONS[s.slug] || '⚡'} {fmtDate(s.start)} · {s.sport} · {fmtDuration(s.durationMin)}
          </option>
        ))}
      </select>
    </div>
  );
}

function SessionStats({ a, accent }) {
  if (!a) return <div className="glass p-3 text-sm text-white/40">—</div>;
  const items = [
    ['Distance', a.distanceKm ? `${fmtKm(a.distanceKm)} km` : '—'],
    ['Durée', fmtDuration(a.durationMin)],
    ['Allure', a.paceMinPerKm ? `${fmtPace(a.paceMinPerKm)} /km` : '—'],
    ['FC moy', a.avgHR ? `${a.avgHR} bpm` : '—'],
    ['FC max', a.maxHR ? `${a.maxHR} bpm` : '—'],
    ['Calories', a.calories ? `${a.calories}` : '—'],
  ];
  const dot = accent === 'cyan' ? 'bg-cyan' : 'bg-lime';
  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
      <div className="mb-2 flex items-center gap-2 text-sm font-medium">
        <span className={`h-2 w-2 rounded-full ${dot}`} />
        {SPORT_ICONS[a.slug] || '⚡'} {a.sport} · <span className="num text-white/50">{fmtDate(a.start)}</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {items.map(([k, v]) => (
          <div key={k}>
            <div className="num text-sm font-semibold text-white/90">{v}</div>
            <div className="label">{k}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
