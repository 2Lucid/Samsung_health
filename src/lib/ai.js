import {
  periodTotals,
  bySport,
  trainingLoad,
  restingHRTrend,
  sleepStats,
  weeklyVolume,
  personalRecords,
  maxObservedHR,
  zoneDistribution,
} from './stats.js';
import { fmtDate } from './format.js';

// Modèle par défaut : le plus capable. Modifiable dans les réglages.
export const DEFAULT_MODEL = 'claude-opus-4-8';

export const MODEL_OPTIONS = [
  { id: 'claude-opus-4-8', label: 'Claude Opus 4.8 (le plus capable)' },
  { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6 (rapide / éco)' },
  { id: 'claude-haiku-4-5', label: 'Claude Haiku 4.5 (le plus rapide)' },
];

/**
 * Construit un RÉSUMÉ JSON COMPACT à partir du modèle.
 * C'est la SEULE chose envoyée au LLM — jamais les fichiers bruts.
 */
export function buildSummary(model) {
  const { activities, sleep, restingHR, weight } = model;
  const hrMax = maxObservedHR(activities);

  const totals30 = periodTotals(activities, '30j');
  const totals7 = periodTotals(activities, '7j');
  const totalsYear = periodTotals(activities, 'année');
  const load = trainingLoad(activities);
  const rhr = restingHRTrend(restingHR);
  const sleepS = sleepStats(sleep);
  const weekly = weeklyVolume(activities, 12).map((w) => ({
    semaine: w.label,
    km: +w.distanceKm.toFixed(1),
    min: Math.round(w.durationMin),
    seances: w.sessions,
  }));
  const sports30 = bySport(activities, '30j').map((s) => ({
    sport: s.sport,
    seances: s.sessions,
    km: +s.distanceKm.toFixed(1),
    min: Math.round(s.durationMin),
  }));
  const zones = zoneDistribution(activities, null, hrMax)
    .filter((z) => z.minutes > 0)
    .map((z) => ({ zone: z.name, pct: z.pct }));
  const records = personalRecords(activities).map((r) => ({
    record: r.label,
    valeur: r.value,
    unite: r.unit,
    sport: r.sport,
  }));

  return {
    periode: model.meta?.range
      ? { du: fmtDate(model.meta.range.from), au: fmtDate(model.meta.range.to) }
      : null,
    volumes: {
      '7j': compactTotals(totals7),
      '30j': compactTotals(totals30),
      année: compactTotals(totalsYear),
    },
    volume_hebdo_12s: weekly,
    repartition_sports_30j: sports30,
    charge: load.current
      ? {
          forme_CTL: load.current.ctl,
          fatigue_ATL: load.current.atl,
          fraicheur_TSB: load.current.tsb,
          ratio_aigu_chronique: load.current.acwr,
          statut: load.current.status.label,
        }
      : null,
    fc_repos: rhr.trend
      ? {
          recente: Math.round(rhr.trend.late),
          ancienne: Math.round(rhr.trend.early),
          variation: Math.round(rhr.trend.delta),
        }
      : null,
    zones_fc: zones,
    sommeil: sleepS
      ? {
          duree_moy_h: +sleepS.avgDuration.toFixed(1),
          efficacite_moy: sleepS.avgEfficiency ? Math.round(sleepS.avgEfficiency) : null,
          regularite_coucher_h: sleepS.regularity ? +sleepS.regularity.toFixed(1) : null,
          nuits: sleepS.nights,
        }
      : null,
    poids: weight.length
      ? { recent: weight[weight.length - 1].weight, points: weight.length }
      : null,
    records,
  };
}

function compactTotals(t) {
  if (!t?.current) return null;
  return {
    seances: t.current.sessions,
    km: +t.current.distanceKm.toFixed(1),
    min: Math.round(t.current.durationMin),
    kcal: Math.round(t.current.calories),
    vs_periode_prec: t.delta
      ? { km: Math.round(t.delta.distanceKm), seances: Math.round(t.delta.sessions) }
      : null,
  };
}

const SYSTEM_PROMPT = `Tu es un coach sportif expert et un physiologiste de l'entraînement.
On te fournit un RÉSUMÉ STATISTIQUE AGRÉGÉ des données d'entraînement d'un athlète
(volumes, charge CTL/ATL/TSB, ratio aigu:chronique, FC de repos, zones de FC, sommeil, records).
Aucune donnée brute, uniquement des agrégats.

Analyse en français, ton direct, motivant mais lucide. Structure ta réponse avec des sections claires.
Couvre, quand les données le permettent :
1. État de forme actuel (lis CTL = forme, ATL = fatigue, TSB = fraîcheur ; ACWR : zone optimale 0.8–1.3, risque > 1.5).
2. Tendance de progression (volumes hebdo, comparatif périodes).
3. FC de repos comme proxy de récupération (une hausse durable = fatigue/stress).
4. Sommeil et son impact probable sur la perf.
5. Recommandation d'entraînement pour les prochains jours (concrète : type de séance, intensité, repos).
6. Une estimation de performance si pertinent (ex : potentiel sur 10 km d'après l'allure/volume), en précisant que c'est une projection.
7. Détection d'anomalie / alerte surentraînement le cas échéant.

Sois concis et actionnable. N'invente pas de données absentes : si une métrique manque, dis-le brièvement.
Termine par 1 conseil prioritaire de la semaine.`;

/**
 * Appel streaming à l'API Anthropic, directement depuis le navigateur.
 * @param {object} opts
 * @param {string} opts.apiKey
 * @param {string} opts.model
 * @param {object} opts.summary  résumé JSON compact
 * @param {string} opts.question optionnel : question libre de l'utilisateur
 * @param {(chunk:string)=>void} opts.onText
 * @param {AbortSignal} opts.signal
 */
export async function streamCoach({ apiKey, model, summary, question, onText, signal }) {
  if (!apiKey) throw new Error('Clé API manquante.');

  const userContent =
    (question
      ? `Question : ${question}\n\n`
      : `Fais une analyse complète et donne tes recommandations.\n\n`) +
    `Voici le résumé agrégé de mes données (JSON) :\n\`\`\`json\n${JSON.stringify(summary, null, 2)}\n\`\`\``;

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    signal,
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      // Autorise l'appel direct depuis le navigateur (sinon CORS bloque).
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: model || DEFAULT_MODEL,
      max_tokens: 2048,
      stream: true,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userContent }],
    }),
  });

  if (!res.ok || !res.body) {
    let msg = `Erreur API (${res.status})`;
    try {
      const j = await res.json();
      if (j?.error?.message) msg = j.error.message;
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }

  // Parsing SSE
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const data = trimmed.slice(5).trim();
      if (data === '[DONE]') continue;
      try {
        const evt = JSON.parse(data);
        if (
          evt.type === 'content_block_delta' &&
          evt.delta?.type === 'text_delta' &&
          evt.delta.text
        ) {
          onText(evt.delta.text);
        }
      } catch {
        /* ligne partielle, on ignore */
      }
    }
  }
}
