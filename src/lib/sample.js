import { dayKey } from './model.js';

// Petit jeu d'exemple SYNTHÉTIQUE (clairement marqué démo) pour visualiser
// l'app avant d'importer ses vraies données. Rien de tout cela n'est réel.

const DAY = 86400000;
const SPORTS = [
  { slug: 'run', name: 'Course', code: 1002 },
  { slug: 'bike', name: 'Vélo', code: 11007 },
  { slug: 'strength', name: 'Musculation', code: 15001 },
  { slug: 'hike', name: 'Randonnée', code: 13001 },
];

function rand(seed) {
  // PRNG déterministe simple
  let x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

export function buildSampleModel() {
  const now = Date.now();
  const activities = [];
  const days = [];
  const sleep = [];
  const restingHR = [];
  const weight = [];

  let id = 0;
  for (let i = 220; i >= 0; i--) {
    const ts = now - i * DAY;
    const d = new Date(ts);
    const r = rand(i + 1);

    // Activité ~ 1 jour sur 2
    if (r > 0.45) {
      const sp = SPORTS[Math.floor(rand(i * 3) * SPORTS.length)];
      const dur = 35 + Math.floor(rand(i * 5) * 70); // min
      const distance =
        sp.slug === 'run' ? dur * (0.16 + rand(i * 7) * 0.02) :
        sp.slug === 'bike' ? dur * (0.4 + rand(i * 7) * 0.1) :
        sp.slug === 'hike' ? dur * 0.08 : 0;
      const avgHR = 120 + Math.floor(rand(i * 9) * 45);
      const start = ts - 10 * 3600000;
      activities.push({
        id: `demo-${id++}`,
        start,
        end: start + dur * 60000,
        typeCode: sp.code,
        sport: sp.name,
        slug: sp.slug,
        durationMin: dur,
        distanceKm: +distance.toFixed(2),
        calories: Math.round(dur * (7 + rand(i * 11) * 4)),
        avgHR,
        maxHR: avgHR + 15 + Math.floor(rand(i * 13) * 20),
        minHR: 70,
        cadence: sp.slug === 'run' ? 165 + Math.floor(rand(i) * 15) : null,
        elevGain: sp.slug === 'hike' ? Math.round(rand(i * 2) * 600) : Math.round(rand(i) * 120),
        paceMinPerKm: distance > 0 ? +(dur / distance).toFixed(2) : null,
        liveRef: null,
      });
    }

    days.push({
      date: dayKey(d),
      ts,
      steps: 4000 + Math.floor(rand(i * 17) * 9000),
      calories: 300 + Math.floor(rand(i * 19) * 500),
      distanceKm: +(2 + rand(i * 21) * 7).toFixed(1),
      activeMin: 20 + Math.floor(rand(i * 23) * 80),
    });

    // Sommeil
    const dur = 6 + rand(i * 29) * 2.5;
    const sStart = ts - (DAY - 23 * 3600000) - rand(i * 31) * 2 * 3600000;
    sleep.push({
      date: dayKey(d),
      start: sStart,
      end: sStart + dur * 3600000,
      durationH: +dur.toFixed(1),
      efficiency: 78 + Math.round(rand(i * 33) * 18),
      light: Math.round(dur * 60 * 0.55),
      deep: Math.round(dur * 60 * 0.18),
      rem: Math.round(dur * 60 * 0.22),
      awake: Math.round(dur * 60 * 0.05),
      bedHour: new Date(sStart).getHours() + new Date(sStart).getMinutes() / 60,
    });

    // FC repos avec une légère dérive
    restingHR.push({
      date: dayKey(d),
      ts,
      resting: Math.round(54 + rand(i * 37) * 8 + (i < 60 ? 2 : 0)),
    });

    // Poids ~ 1 fois / 5 jours
    if (i % 5 === 0) {
      weight.push({
        date: dayKey(d),
        ts,
        weight: +(74 - i * 0.01 + rand(i * 41) * 0.8).toFixed(1),
        bodyFat: +(16 + rand(i) * 2).toFixed(1),
        muscle: null,
      });
    }
  }

  return {
    activities,
    days,
    sleep,
    restingHR,
    weight,
    jsons: {},
    meta: {
      range: { from: activities[0]?.start ?? now - 220 * DAY, to: now },
      counts: {
        activities: activities.length,
        days: days.length,
        sleep: sleep.length,
        restingHR: restingHR.length,
        weight: weight.length,
      },
      importedAt: Date.now(),
      demo: true,
    },
  };
}
