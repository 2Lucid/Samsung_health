import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  KeyRound,
  Send,
  Loader2,
  ShieldCheck,
  Eye,
  EyeOff,
  Square,
  Brain,
} from 'lucide-react';
import BentoCard from '../BentoCard.jsx';
import { buildSummary, streamCoach, MODEL_OPTIONS, DEFAULT_MODEL } from '../../lib/ai.js';

const QUICK_PROMPTS = [
  'Fais mon résumé hebdo et ma recommandation du jour.',
  'Suis-je en train de surentraîner ? Analyse ma charge.',
  'Estime mon chrono potentiel sur 10 km.',
  "Comment optimiser ma récupération cette semaine ?",
];

export default function AIPanel({ model, settings, onSaveSettings }) {
  const [apiKey, setApiKey] = useState(settings.apiKey || '');
  const [modelId, setModelId] = useState(settings.model || DEFAULT_MODEL);
  const [showKey, setShowKey] = useState(false);
  const [question, setQuestion] = useState('');
  const [output, setOutput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const summary = useMemo(() => buildSummary(model), [model]);

  const persist = (key, mdl) => {
    onSaveSettings({ ...settings, apiKey: key, model: mdl });
  };

  const run = async (q) => {
    if (!apiKey) {
      setError('Renseigne ta clé API Anthropic ci-dessus pour activer l\'analyse IA.');
      return;
    }
    setError(null);
    setOutput('');
    setStreaming(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      await streamCoach({
        apiKey,
        model: modelId,
        summary,
        question: q || question || null,
        signal: controller.signal,
        onText: (t) => setOutput((prev) => prev + t),
      });
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message || 'Erreur lors de l\'appel à l\'IA.');
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const stop = () => abortRef.current?.abort();

  return (
    <div className="space-y-6">
      <header>
        <div className="label mb-1">Couche IA</div>
        <h2 className="font-display text-3xl font-bold tracking-tight">Analyse IA · ton coach</h2>
      </header>

      {/* Avis confidentialité */}
      <div className="flex items-start gap-3 rounded-xl border border-lime/20 bg-lime/[0.04] p-3 text-sm">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
        <p className="text-white/65">
          Seul un <span className="text-lime">résumé statistique agrégé</span> (JSON compact) est envoyé au modèle —
          jamais tes fichiers bruts ni tes séances individuelles. Ta clé API reste stockée localement dans ton navigateur.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Réglages */}
        <BentoCard title="Connexion API" icon={KeyRound} accent="cyan" interactive={false} span="lg:col-span-1">
          <div className="space-y-3">
            <div>
              <label className="label mb-1 block">Clé API Anthropic</label>
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => {
                    setApiKey(e.target.value);
                    persist(e.target.value, modelId);
                  }}
                  placeholder="sk-ant-..."
                  className="num w-full rounded-lg border border-white/10 bg-void-700 px-3 py-2 pr-9 text-xs text-white outline-none focus:border-cyan/50"
                />
                <button
                  onClick={() => setShowKey((s) => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70"
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1 text-[10px] text-white/35">
                console.anthropic.com → API Keys. Reste sur ton appareil.
              </p>
            </div>
            <div>
              <label className="label mb-1 block">Modèle</label>
              <select
                value={modelId}
                onChange={(e) => {
                  setModelId(e.target.value);
                  persist(apiKey, e.target.value);
                }}
                className="num w-full rounded-lg border border-white/10 bg-void-700 px-3 py-2 text-xs text-white outline-none focus:border-cyan/50"
              >
                {MODEL_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>{m.label}</option>
                ))}
              </select>
            </div>
            <details className="group">
              <summary className="cursor-pointer list-none text-[11px] text-white/40 hover:text-white/60">
                Voir le résumé envoyé →
              </summary>
              <pre className="num mt-2 max-h-52 overflow-auto rounded-lg bg-void-900/60 p-2 text-[9px] leading-relaxed text-white/45">
                {JSON.stringify(summary, null, 1)}
              </pre>
            </details>
          </div>
        </BentoCard>

        {/* Sortie / conversation */}
        <BentoCard title="Analyse du coach" icon={Sparkles} accent="lime" interactive={false} span="lg:col-span-2">
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                onClick={() => {
                  setQuestion(p);
                  run(p);
                }}
                disabled={streaming}
                className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-white/70 transition hover:border-lime/40 hover:text-white disabled:opacity-40"
              >
                {p}
              </button>
            ))}
          </div>

          <div className="mt-4 min-h-[260px] rounded-xl border border-white/[0.06] bg-void-900/40 p-4">
            <AnimatePresence mode="wait">
              {error ? (
                <motion.p key="err" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm text-magenta">
                  {error}
                </motion.p>
              ) : output ? (
                <CoachOutput key="out" text={output} streaming={streaming} />
              ) : streaming ? (
                <motion.div key="load" className="flex items-center gap-2 text-sm text-white/50">
                  <Brain className="h-4 w-4 animate-pulse text-lime" />
                  Le coach analyse tes données…
                </motion.div>
              ) : (
                <motion.div key="empty" className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center">
                  <Sparkles className="h-7 w-7 text-lime/60" />
                  <p className="text-sm text-white/45">
                    Pose une question ou lance une analyse rapide.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Saisie libre */}
          <div className="mt-3 flex items-end gap-2">
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) run();
              }}
              rows={2}
              placeholder="Pose ta question à ton coach… (⌘/Ctrl + Entrée)"
              className="flex-1 resize-none rounded-lg border border-white/10 bg-void-700 px-3 py-2 text-sm text-white outline-none focus:border-lime/50"
            />
            {streaming ? (
              <button
                onClick={stop}
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-magenta/20 text-magenta transition hover:bg-magenta/30"
                title="Arrêter"
              >
                <Square className="h-4 w-4" />
              </button>
            ) : (
              <button
                onClick={() => run()}
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-lime text-void-900 transition hover:opacity-90"
                title="Envoyer"
              >
                {streaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </button>
            )}
          </div>
        </BentoCard>
      </div>
    </div>
  );
}

// Rendu type "machine à écrire" : le texte arrive en streaming, on ajoute un curseur.
function CoachOutput({ text, streaming }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm leading-relaxed text-white/85">
      <FormattedText text={text} />
      {streaming && <span className="ml-0.5 inline-block h-4 w-[2px] animate-pulse bg-lime align-middle" />}
    </motion.div>
  );
}

// Mini-formatage markdown (titres ##, gras **, listes -) sans dépendance lourde.
function FormattedText({ text }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        const t = line.trim();
        if (!t) return <div key={i} className="h-1" />;
        if (/^#{1,3}\s/.test(t))
          return (
            <h4 key={i} className="font-display text-base font-semibold text-lime">
              {inline(t.replace(/^#{1,3}\s/, ''))}
            </h4>
          );
        if (/^[-*]\s/.test(t))
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span className="text-lime">·</span>
              <span>{inline(t.replace(/^[-*]\s/, ''))}</span>
            </div>
          );
        if (/^\d+\.\s/.test(t))
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span className="num text-cyan">{t.match(/^(\d+)\./)[1]}.</span>
              <span>{inline(t.replace(/^\d+\.\s/, ''))}</span>
            </div>
          );
        return <p key={i}>{inline(t)}</p>;
      })}
    </div>
  );
}

function inline(s) {
  // gras **...**
  const parts = s.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    /^\*\*[^*]+\*\*$/.test(p) ? (
      <strong key={i} className="font-semibold text-white">{p.slice(2, -2)}</strong>
    ) : (
      <span key={i}>{p}</span>
    ),
  );
}
