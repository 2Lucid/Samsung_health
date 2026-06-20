import {
  parseCsv,
  findCsv,
  findAllCsv,
  FILE_PATTERNS,
} from './parser.js';

/**
 * Transforme les CSV bruts Samsung Health en un modèle interne propre.
 *
 * Modèle :
 *  {
 *    activities: Activity[],   // séances de sport
 *    days: DaySummary[],       // résumé quotidien (pas, calories, ...)
 *    sleep: SleepNight[],      // nuits de sommeil
 *    restingHR: RestingHR[],   // FC de repos (par jour)
 *    weight: WeightPoint[],    // poids
 *    jsons,                    // données granulaires (séries intra-séance)
 *    meta: { range, counts }
 *  }
 */

// ---- Helpers de colonnes ---------------------------------------------------

/** Récupère la 1re colonne dont le nom (normalisé) matche un des candidats. */
function pick(row, ...candidates) {
  for (const c of candidates) {
    if (row[c] !== undefined && row[c] !== '') return row[c];
  }
  // recherche par suffixe (robustesse)
  const keys = Object.keys(row);
  for (const c of candidates) {
    const k = keys.find((key) => key === c || key.endsWith('_' + c) || key.endsWith(c));
    if (k && row[k] !== undefined && row[k] !== '') return row[k];
  }
  return undefined;
}

function num(v) {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

// ---- Timestamps ------------------------------------------------------------

/**
 * Gère :
 *  - epoch en millisecondes ("1623456789000")
 *  - epoch en secondes (rare)
 *  - "YYYY-MM-DD HH:MM:SS.SSS" (heure locale Samsung)
 * @returns {Date|null}
 */
export function parseTime(v) {
  if (v === undefined || v === null || v === '') return null;
  const s = String(v).trim();

  // Epoch numérique pur
  if (/^\d{10,}$/.test(s)) {
    let n = Number(s);
    if (s.length <= 11) n *= 1000; // secondes -> ms
    const d = new Date(n);
    return isNaN(d) ? null : d;
  }

  // "YYYY-MM-DD HH:MM:SS(.SSS)" -> on traite comme heure locale
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
  if (m) {
    const [, y, mo, da, h, mi, se] = m.map(Number);
    const d = new Date(y, mo - 1, da, h, mi, se);
    return isNaN(d) ? null : d;
  }

  const d = new Date(s);
  return isNaN(d) ? null : d;
}

export const dayKey = (d) => {
  if (!d) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

// ---- Mapping des types d'exercice Samsung ----------------------------------
// Codes numériques officiels Samsung Health -> {nom FR, icône, slug}
export const EXERCISE_TYPES = {
  1001: { name: 'Marche', slug: 'walk' },
  1002: { name: 'Course', slug: 'run' },
  11007: { name: 'Vélo', slug: 'bike' },
  13001: { name: 'Randonnée', slug: 'hike' },
  14001: { name: 'Natation', slug: 'swim' },
  15001: { name: 'Musculation', slug: 'strength' },
  9001: { name: 'Saut à la corde', slug: 'other' },
  10007: { name: 'Course tapis', slug: 'run' },
  11008: { name: 'Vélo d\'appart.', slug: 'bike' },
  6001: { name: 'Yoga', slug: 'yoga' },
  2001: { name: 'Squat', slug: 'strength' },
  7001: { name: 'Pilates', slug: 'yoga' },
  3001: { name: 'Tapis course', slug: 'run' },
};

export function exerciseLabel(typeCode) {
  const t = EXERCISE_TYPES[typeCode];
  if (t) return t;
  return { name: 'Activité', slug: 'other' };
}

// ---- Parsers par domaine ---------------------------------------------------

function parseActivities(csvMap, jsons) {
  const texts = findAllCsv(csvMap, FILE_PATTERNS.exercise);
  const out = [];
  for (const text of texts) {
    for (const row of parseCsv(text)) {
      const start = parseTime(pick(row, 'start_time', 'create_time'));
      if (!start) continue;
      const durationMs = num(pick(row, 'duration')) ?? null;
      const typeCode = num(pick(row, 'exercise_type'));
      const label = exerciseLabel(typeCode);

      const distance = num(pick(row, 'distance')); // mètres
      const calories = num(pick(row, 'calorie'));
      const durationMin = durationMs != null ? durationMs / 60000 : null;
      const avgHR = num(pick(row, 'mean_heart_rate', 'heart_rate'));
      const maxHR = num(pick(row, 'max_heart_rate'));
      const minHR = num(pick(row, 'min_heart_rate'));
      const cadence = num(pick(row, 'mean_cadence'));
      const elevGain = num(pick(row, 'altitude_gain', 'incline_distance'));
      const liveRef = pick(row, 'live_data', 'location_data');

      out.push({
        id: pick(row, 'datauuid', 'exercise_custom_type') || `${+start}-${typeCode}`,
        start: +start,
        end: durationMs ? +start + durationMs : null,
        typeCode,
        sport: label.name,
        slug: label.slug,
        durationMin,
        distanceKm: distance != null ? distance / 1000 : null,
        calories,
        avgHR,
        maxHR,
        minHR,
        cadence,
        elevGain,
        paceMinPerKm:
          distance && durationMin && distance > 0
            ? durationMin / (distance / 1000)
            : null,
        liveRef: liveRef || null,
      });
    }
  }
  out.sort((a, b) => a.start - b.start);
  return out;
}

function parseDays(csvMap) {
  const text = findCsv(csvMap, FILE_PATTERNS.daySummary);
  if (!text) return [];
  const out = [];
  for (const row of parseCsv(text)) {
    const date = parseTime(pick(row, 'day_time', 'create_time', 'start_time'));
    if (!date) continue;
    out.push({
      date: dayKey(date),
      ts: +date,
      steps: num(pick(row, 'step_count', 'total_step_count')) ?? 0,
      calories: num(pick(row, 'active_calorie', 'calorie', 'total_calorie')) ?? 0,
      distanceKm: (num(pick(row, 'distance')) ?? 0) / 1000,
      activeMin: (num(pick(row, 'active_time', 'others_time')) ?? 0) / 60000,
    });
  }
  out.sort((a, b) => a.ts - b.ts);
  return dedupeByDate(out);
}

function parseSleep(csvMap) {
  const text = findCsv(csvMap, FILE_PATTERNS.sleep);
  if (!text) return [];
  const out = [];
  for (const row of parseCsv(text)) {
    const start = parseTime(pick(row, 'start_time', 'sleep_start_time', 'bed_time'));
    const end = parseTime(pick(row, 'end_time', 'sleep_end_time', 'wake_up_time'));
    if (!start) continue;
    const durMs = end ? +end - +start : num(pick(row, 'duration')) ?? null;
    const eff = num(pick(row, 'efficiency', 'sleep_score'));
    out.push({
      date: dayKey(end || start),
      start: +start,
      end: end ? +end : null,
      durationH: durMs != null ? durMs / 3600000 : null,
      efficiency: eff,
      // stades (minutes) si présents
      light: num(pick(row, 'light_duration')),
      deep: num(pick(row, 'deep_duration')),
      rem: num(pick(row, 'rem_duration')),
      awake: num(pick(row, 'awake_duration')),
      bedHour: start.getHours() + start.getMinutes() / 60,
    });
  }
  out.sort((a, b) => a.start - b.start);
  return out;
}

function parseRestingHR(csvMap) {
  const text = findCsv(csvMap, FILE_PATTERNS.heartRate);
  if (!text) return [];
  // On agrège la FC par jour et on prend un proxy de FC de repos
  // (10e percentile des mesures du jour).
  const byDay = new Map();
  for (const row of parseCsv(text)) {
    const t = parseTime(pick(row, 'start_time', 'create_time', 'end_time'));
    const hr = num(pick(row, 'heart_rate', 'min', 'mean'));
    if (!t || hr == null || hr < 25 || hr > 230) continue;
    const k = dayKey(t);
    if (!byDay.has(k)) byDay.set(k, []);
    byDay.get(k).push(hr);
  }
  const out = [];
  for (const [date, arr] of byDay) {
    arr.sort((a, b) => a - b);
    const idx = Math.floor(arr.length * 0.1);
    out.push({ date, ts: +parseTime(date + ' 00:00:00'), resting: Math.round(arr[idx]) });
  }
  out.sort((a, b) => a.ts - b.ts);
  return out;
}

function parseWeight(csvMap) {
  const text = findCsv(csvMap, FILE_PATTERNS.weight);
  if (!text) return [];
  const out = [];
  for (const row of parseCsv(text)) {
    const t = parseTime(pick(row, 'start_time', 'create_time'));
    const w = num(pick(row, 'weight'));
    if (!t || w == null) continue;
    out.push({
      date: dayKey(t),
      ts: +t,
      weight: w,
      bodyFat: num(pick(row, 'body_fat')),
      muscle: num(pick(row, 'skeletal_muscle_mass', 'muscle_mass')),
    });
  }
  out.sort((a, b) => a.ts - b.ts);
  return dedupeByDate(out);
}

function dedupeByDate(arr) {
  const seen = new Map();
  for (const it of arr) seen.set(it.date, it); // garde le dernier
  return [...seen.values()].sort((a, b) => a.ts - b.ts);
}

// ---- Point d'entrée --------------------------------------------------------

export function buildModel({ csv, jsons }) {
  const activities = parseActivities(csv, jsons);
  const days = parseDays(csv);
  const sleep = parseSleep(csv);
  const restingHR = parseRestingHR(csv);
  const weight = parseWeight(csv);

  const allTs = [
    ...activities.map((a) => a.start),
    ...days.map((d) => d.ts),
    ...sleep.map((s) => s.start),
  ].filter(Boolean);

  const range = allTs.length
    ? { from: Math.min(...allTs), to: Math.max(...allTs) }
    : null;

  return {
    activities,
    days,
    sleep,
    restingHR,
    weight,
    jsons: jsons || {},
    meta: {
      range,
      counts: {
        activities: activities.length,
        days: days.length,
        sleep: sleep.length,
        restingHR: restingHR.length,
        weight: weight.length,
      },
      importedAt: Date.now(),
    },
  };
}

/**
 * Extrait la série de FC intra-séance depuis le dossier jsons/ (best-effort).
 * @returns {{t:number, hr:number}[]} ou []
 */
export function extractHRSeries(activity, jsons) {
  if (!activity?.liveRef || !jsons) return [];
  const ref = String(activity.liveRef).split('/').pop().replace(/\.json$/i, '');
  const key = Object.keys(jsons).find((k) => k.includes(ref));
  if (!key) return [];
  try {
    const data = JSON.parse(jsons[key]);
    const arr = Array.isArray(data) ? data : data.live_data || data.data || [];
    return arr
      .map((p) => ({
        t: parseTime(p.start_time || p.time || p.timestamp)?.valueOf() ?? null,
        hr: Number(p.heart_rate ?? p.hr ?? p.heartRate),
      }))
      .filter((p) => p.t && Number.isFinite(p.hr) && p.hr > 0);
  } catch {
    return [];
  }
}
