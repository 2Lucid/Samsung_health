import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ScatterChart,
  Scatter,
  Cell,
  ReferenceLine,
} from 'recharts';

const ACCENTS = {
  lime: '#9EFF00',
  cyan: '#00E5FF',
  magenta: '#FF2EA6',
  orange: '#FF7A1A',
};

const axisProps = {
  stroke: 'rgba(255,255,255,0.25)',
  tick: { fill: 'rgba(255,255,255,0.4)', fontSize: 10, fontFamily: 'JetBrains Mono' },
  tickLine: false,
  axisLine: false,
};

function CockpitTooltip({ active, payload, label, formatter, unit }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-strong rounded-lg px-3 py-2 text-xs shadow-card">
      {label != null && <div className="num mb-1 text-white/50">{label}</div>}
      {payload.map((p, i) => (
        <div key={i} className="num flex items-center gap-2 text-white/90">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.stroke }} />
          <span className="text-white/50">{p.name}</span>
          <span className="font-semibold">
            {formatter ? formatter(p.value, p.name) : p.value}
            {unit ? ` ${unit}` : ''}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Aire avec dégradé + tracé glow + draw-in. */
export function GlowArea({ data, x, y, accent = 'lime', height = 180, unit, formatter, yDomain }) {
  const color = ACCENTS[accent] || accent;
  const id = `grad-${y}-${accent}`;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.4} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
          <filter id={`glow-${id}`}>
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
        <XAxis dataKey={x} {...axisProps} minTickGap={28} />
        <YAxis {...axisProps} width={40} domain={yDomain || ['auto', 'auto']} />
        <Tooltip content={<CockpitTooltip unit={unit} formatter={formatter} />} cursor={{ stroke: 'rgba(255,255,255,0.15)' }} />
        <Area
          type="monotone"
          dataKey={y}
          stroke={color}
          strokeWidth={2}
          fill={`url(#${id})`}
          filter={`url(#glow-${id})`}
          animationDuration={1300}
          dot={false}
          activeDot={{ r: 4, fill: color, stroke: '#0A0B0F', strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/** Plusieurs lignes (ex : CTL/ATL/TSB). series: [{key,name,accent}] */
export function MultiLine({ data, x, series, height = 220, refZero = false, formatter }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          {series.map((s) => (
            <filter id={`gl-${s.key}`} key={s.key}>
              <feGaussianBlur stdDeviation="2.5" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          ))}
        </defs>
        <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
        <XAxis dataKey={x} {...axisProps} minTickGap={36} />
        <YAxis {...axisProps} width={40} />
        <Tooltip content={<CockpitTooltip formatter={formatter} />} cursor={{ stroke: 'rgba(255,255,255,0.15)' }} />
        {refZero && <ReferenceLine y={0} stroke="rgba(255,255,255,0.2)" strokeDasharray="3 3" />}
        {series.map((s) => (
          <Line
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.name}
            stroke={ACCENTS[s.accent] || s.accent}
            strokeWidth={2}
            dot={false}
            filter={`url(#gl-${s.key})`}
            animationDuration={1300}
            activeDot={{ r: 4 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

/** Barres (ex : volume hebdo). */
export function GlowBars({ data, x, y, accent = 'cyan', height = 200, unit, formatter }) {
  const color = ACCENTS[accent] || accent;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id={`bar-${y}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.95} />
            <stop offset="100%" stopColor={color} stopOpacity={0.3} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
        <XAxis dataKey={x} {...axisProps} minTickGap={10} />
        <YAxis {...axisProps} width={40} />
        <Tooltip content={<CockpitTooltip unit={unit} formatter={formatter} />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
        <Bar dataKey={y} fill={`url(#bar-${y})`} radius={[4, 4, 0, 0]} animationDuration={1100} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Nuage de points (corrélations). */
export function GlowScatter({ data, x, y, xName, yName, accent = 'magenta', height = 220, formatter }) {
  const color = ACCENTS[accent] || accent;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ScatterChart margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
        <CartesianGrid stroke="rgba(255,255,255,0.05)" />
        <XAxis type="number" dataKey={x} name={xName} {...axisProps} />
        <YAxis type="number" dataKey={y} name={yName} {...axisProps} width={40} />
        <Tooltip content={<CockpitTooltip formatter={formatter} />} cursor={{ strokeDasharray: '3 3', stroke: 'rgba(255,255,255,0.15)' }} />
        <Scatter data={data} fill={color}>
          {data.map((_, i) => (
            <Cell key={i} fill={color} fillOpacity={0.65} />
          ))}
        </Scatter>
      </ScatterChart>
    </ResponsiveContainer>
  );
}

export { ACCENTS };
