import { dayKey, parseTime } from './model.js';

const DAY = 86400000;

// ---- Périodes --------------------------------------------------------------

export const PERIODS = {
  '7j': 7,
  '30j': 30,
  année: 365,
  'all-time': Infinity,
};

function periodBounds(periodKey, now = Date.now()) {
  const days = PERIODS[periodKey] ?? Infinity;
  if (days === Infinity) return { from: -Infinity, to: now };
  return { from: now - days * DAY, to: now };
}

// ---- Totaux par période (avec comparatif période précédente) ---------------

export function periodTotals(activities, periodKey, now = Date.now()) {
  const days = PERIODS[periodKey] ?? Infinity;
  const cur = sumWindow(activities, now - (days === Infinity ? Infinity : days * DAY), now);
  let prev = null;
  if (days !== Infinity) {
    prev = sumWindow(activities, now - 2 * days * DAY, now - days * DAY);
  }
  return {
    current: cur,
    previous: prev,
    delta: prev ? deltas(cur, prev) : null,
  };
}

function sumWindow(activities, from, to) {
  const acc = { sessions: 0, distanceKm: 0, durationMin: 0, calories: 0, elevGain: 0 };
  for (const a of activities) {
    if (a.start < from || a.start > to) continue;
    acc.sessions += 1;
    acc.distanceKm += a.distanceKm || 0;
    acc.durationMin += a.durationMin || 0;
    acc.calories += a.calories || 0;
    acc.elevGain += a.elevGain || 0;
  }
  return acc;
}

function deltas(cur, prev) {
  const pct = (c, p) => (p > 0 ? ((c - p) / p) * 100 : c > 0 ? 100 : 0);
  return {
    sessions: pct(cur.sessions, prev.sessions),
    distanceKm: pct(cur.distanceKm, prev.distanceKm),
    durationMin: pct(cur.durationMin, prev.durationMin),
    calories: pct(cur.calories, prev.calories),
  };
}

// ---- Répartition par sport -------------------------------------------------

export function bySport(activities, periodKey, now = Date.now()) {
  const { from, to } = periodBounds(periodKey, now);
  const map = new Map();
  for (const a of activities) {
    if (a.start < from || a.start > to) continue;
    const k = a.sport;
    if (!map.has(k)) map.set(k, { sport: k, slug: a.slug, sessions: 0, distanceKm: 0, durationMin: 0, calories: 0 });
    const e = map.get(k);
    e.sessions += 1;
    e.distanceKm += a.distanceKm || 0;
    e.durationMin += a.durationMin || 0;
    e.calories += a.calories || 0;
  }
  return [...map.values()].sort((a, b) => b.durationMin - a.durationMin);
}

// ---- Heatmap calendrier (façon contributions GitHub) -----------------------

export function activityHeatmap(activities, days = 365, now = Date.now()) {
  const map = new Map();
  for (const a of activities) {
    const k = dayKey(new Date(a.start));
    map.set(k, (map.get(k) || 0) + (a.durationMin || 1));
  }
  const cells = [];
  const start = new Date(now - days * DAY);
  start.setHours(0, 0, 0, 0);
  let max = 0;
  for (let i = 0; i <= days; i++) {
    const d = new Date(+start + i * DAY);
    const k = dayKey(d);
    const v = map.get(k) || 0;
    if (v > max) max = v;
    cells.push({ date: k, ts: +d, value: v, dow: d.getDay() });
  }
  return { cells, max };
}

// ---- Records perso ---------------------------------------------------------

export function personalRecords(activities) {
  if (!activities.length) return [];
  const records = [];

  const longestDist = maxBy(activities, (a) => a.distanceKm);
  if (longestDist?.distanceKm)
    records.push({ key: 'distance', label: 'Plus longue séance', value: longestDist.distanceKm, unit: 'km', sport: longestDist.sport, ts: longestDist.start });

  const longestTime = maxBy(activities, (a) => a.durationMin);
  if (longestTime?.durationMin)
    records.push({ key: 'duree', label: 'Séance la plus longue', value: Math.round(longestTime.durationMin), unit: 'min', sport: longestTime.sport, ts: longestTime.start });

  const mostElev = maxBy(activities, (a) => a.elevGain);
  if (mostElev?.elevGain)
    records.push({ key: 'deniv', label: 'Plus gros dénivelé', value: Math.round(mostElev.elevGain), unit: 'm D+', sport: mostElev.sport, ts: mostElev.start });

  const mostCal = maxBy(activities, (a) => a.calories);
  if (mostCal?.calories)
    records.push({ key: 'cal', label: 'Plus de calories', value: Math.round(mostCal.calories), unit: 'kcal', sport: mostCal.sport, ts: mostCal.start });

  // Meilleure semaine (distance)
  const weeks = new Map();
  for (const a of activities) {
    const w = weekKey(a.start);
    weeks.set(w, (weeks.get(w) || 0) + (a.distanceKm || 0));
  }
  let bestWeek = null;
  for (const [w, km] of weeks) if (!bestWeek || km > bestWeek.km) bestWeek = { w, km };
  if (bestWeek?.km)
    records.push({ key: 'semaine', label: 'Meilleure semaine', value: bestWeek.km, unit: 'km', sport: 'Toutes', ts: null });

  // Meilleure allure (course, min/km)
  const runs = activities.filter((a) => a.slug === 'run' && a.paceMinPerKm && a.distanceKm >= 1);
  const bestPace = minBy(runs, (a) => a.paceMinPerKm);
  if (bestPace?.paceMinPerKm)
    records.push({ key: 'allure', label: 'Meilleure allure', value: bestPace.paceMinPerKm, unit: 'min/km', sport: 'Course', ts: bestPace.start, pace: true });

  return records;
}

function maxBy(arr, fn) {
  let best = null, bv = -Infinity;
  for (const x of arr) { const v = fn(x); if (v != null && v > bv) { bv = v; best = x; } }
  return best;
}
function minBy(arr, fn) {
  let best = null, bv = Infinity;
  for (const x of arr) { const v = fn(x); if (v != null && v < bv) { bv = v; best = x; } }
  return best;
}

function weekKey(ts) {
  const d = new Date(ts);
  const onejan = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil(((d - onejan) / DAY + onejan.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${week}`;
}

// ---- Volume hebdomadaire ---------------------------------------------------

export function weeklyVolume(activities, weeks = 16, now = Date.now()) {
  const buckets = new Map();
  for (const a of activities) {
    const w = startOfWeek(a.start);
    if (!buckets.has(w)) buckets.set(w, { ts: w, distanceKm: 0, durationMin: 0, sessions: 0 });
    const b = buckets.get(w);
    b.distanceKm += a.distanceKm || 0;
    b.durationMin += a.durationMin || 0;
    b.sessions += 1;
  }
  const out = [];
  const cur = startOfWeek(now);
  for (let i = weeks - 1; i >= 0; i--) {
    const ts = cur - i * 7 * DAY;
    const b = buckets.get(ts) || { ts, distanceKm: 0, durationMin: 0, sessions: 0 };
    out.push({ ...b, label: shortDate(ts) });
  }
  return out;
}

function startOfWeek(ts) {
  const d = new Date(ts);
  const day = (d.getDay() + 6) % 7; // lundi = 0
  d.setHours(0, 0, 0, 0);
  return +d - day * DAY;
}

function shortDate(ts) {
  const d = new Date(ts);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// ---- Charge d'entraînement (CTL / ATL / TSB) -------------------------------
//
// On approxime une charge par séance via un TRIMP simplifié :
//   load = durée(min) * facteur_intensité
// avec facteur déduit de la FC moyenne relative à la FC max observée,
// ou à défaut d'un proxy basé sur le sport.
//
// CTL = forme (moyenne mobile expo 42j)
// ATL = fatigue (moyenne mobile expo 7j)
// TSB = fraîcheur = CTL - ATL

export function maxObservedHR(activities) {
  let m = 0;
  for (const a of activities) if (a.maxHR && a.maxHR > m) m = a.maxHR;
  return m || 190;
}

export function sessionLoad(a, hrMax) {
  if (a.avgHR && hrMax) {
    const frac = Math.min(1, Math.max(0.4, a.avgHR / hrMax));
    // TRIMP exponentiel (modèle de Banister, simplifié, sexe-neutre)
    const trimp = (a.durationMin || 0) * frac * 0.64 * Math.exp(1.92 * frac);
    return trimp;
  }
  // fallback : durée * intensité estimée par sport
  const intensity = { run: 1.0, bike: 0.85, swim: 1.1, hike: 0.7, strength: 0.6, walk: 0.4, yoga: 0.3, other: 0.6 }[a.slug] || 0.6;
  return (a.durationMin || 0) * intensity;
}

export function trainingLoad(activities, now = Date.now()) {
  const hrMax = maxObservedHR(activities);
  // charge quotidienne
  const daily = new Map();
  for (const a of activities) {
    const k = dayKey(new Date(a.start));
    daily.set(k, (daily.get(k) || 0) + sessionLoad(a, hrMax));
  }
  if (!activities.length) return { series: [], current: null };

  const from = activities[0].start;
  const series = [];
  let ctl = 0, atl = 0;
  const ctlK = 1 - Math.exp(-1 / 42);
  const atlK = 1 - Math.exp(-1 / 7);

  const startDay = new Date(from);
  startDay.setHours(0, 0, 0, 0);
  const totalDays = Math.floor((now - +startDay) / DAY);

  for (let i = 0; i <= totalDays; i++) {
    const d = new Date(+startDay + i * DAY);
    const k = dayKey(d);
    const load = daily.get(k) || 0;
    ctl = ctl + ctlK * (load - ctl);
    atl = atl + atlK * (load - atl);
    series.push({
      ts: +d,
      date: k,
      load: Math.round(load),
      ctl: +ctl.toFixed(1),
      atl: +atl.toFixed(1),
      tsb: +(ctl - atl).toFixed(1),
    });
  }

  const last = series[series.length - 1];
  // Ratio aigu:chronique (ACWR) sur les charges
  const acute = sumLastDays(daily, now, 7);
  const chronic = sumLastDays(daily, now, 28) / 4;
  const acwr = chronic > 0 ? acute / chronic : 0;

  return {
    series: series.slice(-180),
    current: last
      ? {
          ctl: last.ctl,
          atl: last.atl,
          tsb: last.tsb,
          acwr: +acwr.toFixed(2),
          status: acwrStatus(acwr),
        }
      : null,
  };
}

function sumLastDays(dailyMap, now, days) {
  let s = 0;
  for (let i = 0; i < days; i++) {
    const k = dayKey(new Date(now - i * DAY));
    s += dailyMap.get(k) || 0;
  }
  return s;
}

function acwrStatus(acwr) {
  if (acwr === 0) return { level: 'repos', label: 'Repos / peu de données', tone: 'cyan' };
  if (acwr < 0.8) return { level: 'sous-charge', label: 'Sous-charge', tone: 'cyan' };
  if (acwr <= 1.3) return { level: 'optimal', label: 'Zone optimale', tone: 'lime' };
  if (acwr <= 1.5) return { level: 'vigilance', label: 'Vigilance', tone: 'orange' };
  return { level: 'risque', label: 'Risque surentraînement', tone: 'magenta' };
}

// ---- Zones de FC -----------------------------------------------------------

export const HR_ZONES = [
  { z: 1, name: 'Z1 Récup', min: 0.5, max: 0.6, color: '#00E5FF' },
  { z: 2, name: 'Z2 Endurance', min: 0.6, max: 0.7, color: '#4ade80' },
  { z: 3, name: 'Z3 Tempo', min: 0.7, max: 0.8, color: '#9EFF00' },
  { z: 4, name: 'Z4 Seuil', min: 0.8, max: 0.9, color: '#FF7A1A' },
  { z: 5, name: 'Z5 VO2max', min: 0.9, max: 1.01, color: '#FF2EA6' },
];

/** Distribution du temps par zone, depuis les séries jsons si dispo, sinon proxy. */
export function zoneDistribution(activities, hrSeriesGetter, hrMax) {
  const minutes = [0, 0, 0, 0, 0];
  for (const a of activities) {
    const series = hrSeriesGetter ? hrSeriesGetter(a) : [];
    if (series.length > 1) {
      // dt entre points
      for (let i = 1; i < series.length; i++) {
        const dt = (series[i].t - series[i - 1].t) / 60000;
        if (dt <= 0 || dt > 5) continue;
        const z = zoneOf(series[i].hr, hrMax);
        minutes[z] += dt;
      }
    } else if (a.avgHR && a.durationMin) {
      // proxy : toute la séance dans la zone de la FC moyenne
      minutes[zoneOf(a.avgHR, hrMax)] += a.durationMin;
    }
  }
  const total = minutes.reduce((s, x) => s + x, 0) || 1;
  return HR_ZONES.map((zone, i) => ({
    ...zone,
    minutes: Math.round(minutes[i]),
    pct: +((minutes[i] / total) * 100).toFixed(1),
  }));
}

function zoneOf(hr, hrMax) {
  const f = hr / hrMax;
  if (f < 0.6) return 0;
  if (f < 0.7) return 1;
  if (f < 0.8) return 2;
  if (f < 0.9) return 3;
  return 4;
}

// ---- Tendance FC de repos --------------------------------------------------

export function restingHRTrend(restingHR) {
  if (!restingHR.length) return { series: [], trend: null };
  const series = restingHR.map((r) => ({ ts: r.ts, date: r.date, resting: r.resting }));
  // tendance simple : moyenne 1er tiers vs dernier tiers
  const n = series.length;
  const third = Math.max(1, Math.floor(n / 3));
  const early = avg(series.slice(0, third).map((s) => s.resting));
  const late = avg(series.slice(-third).map((s) => s.resting));
  return { series, trend: { early, late, delta: late - early } };
}

// ---- Sommeil ---------------------------------------------------------------

export function sleepStats(sleep) {
  if (!sleep.length) return null;
  const durations = sleep.map((s) => s.durationH).filter((x) => x != null);
  const effs = sleep.map((s) => s.efficiency).filter((x) => x != null);
  const bedHours = sleep.map((s) => s.bedHour).filter((x) => x != null);
  return {
    avgDuration: avg(durations),
    avgEfficiency: effs.length ? avg(effs) : null,
    regularity: bedHours.length ? stddev(bedHours) : null, // écart-type de l'heure de coucher
    nights: sleep.length,
    hasStages: sleep.some((s) => s.deep != null || s.rem != null),
  };
}

/** Croisement sommeil (nuit N) -> perf du lendemain (séance jour N+1). */
export function sleepVsNextDayPerf(sleep, activities, hrMax) {
  const points = [];
  const byDay = new Map();
  for (const a of activities) {
    const k = dayKey(new Date(a.start));
    if (!byDay.has(k)) byDay.set(k, []);
    byDay.get(k).push(a);
  }
  for (const s of sleep) {
    if (!s.durationH || !s.date) continue;
    const next = dayKey(new Date(parseTime(s.date + ' 12:00:00') + DAY));
    const acts = byDay.get(next);
    if (!acts || !acts.length) continue;
    const load = acts.reduce((sum, a) => sum + sessionLoad(a, hrMax), 0);
    points.push({ sleep: +s.durationH.toFixed(1), load: Math.round(load), date: next });
  }
  return points;
}

// ---- Corrélations ----------------------------------------------------------

export function pearson(pairs) {
  const n = pairs.length;
  if (n < 3) return null;
  const xs = pairs.map((p) => p[0]);
  const ys = pairs.map((p) => p[1]);
  const mx = avg(xs), my = avg(ys);
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    dx += (xs[i] - mx) ** 2;
    dy += (ys[i] - my) ** 2;
  }
  const den = Math.sqrt(dx * dy);
  return den === 0 ? null : +(num / den).toFixed(2);
}

export function weightVsPerf(weight, activities, hrMax) {
  // poids du jour vs charge moyenne des séances proches
  const byDay = new Map();
  for (const a of activities) byDay.set(dayKey(new Date(a.start)), (byDay.get(dayKey(new Date(a.start))) || 0) + sessionLoad(a, hrMax));
  const points = [];
  for (const w of weight) {
    const load = byDay.get(w.date);
    if (load) points.push({ weight: w.weight, load: Math.round(load), date: w.date });
  }
  return { points, r: pearson(points.map((p) => [p.weight, p.load])) };
}

// ---- Utils -----------------------------------------------------------------

function avg(arr) {
  if (!arr.length) return 0;
  return arr.reduce((s, x) => s + x, 0) / arr.length;
}
function stddev(arr) {
  if (arr.length < 2) return 0;
  const m = avg(arr);
  return Math.sqrt(avg(arr.map((x) => (x - m) ** 2)));
}
