import React, { useEffect, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';

import Background from './components/Background.jsx';
import EmptyState from './components/EmptyState.jsx';
import Sidebar from './components/Sidebar.jsx';
import { SkeletonGrid } from './components/Skeleton.jsx';

import Overview from './components/sections/Overview.jsx';
import Performance from './components/sections/Performance.jsx';
import Sleep from './components/sections/Sleep.jsx';
import Correlations from './components/sections/Correlations.jsx';
import AIPanel from './components/sections/AIPanel.jsx';

import { readDrop } from './lib/parser.js';
import { buildModel } from './lib/model.js';
import { buildSampleModel } from './lib/sample.js';
import {
  saveModel,
  loadModel,
  clearModel,
  saveSettings,
  loadSettings,
} from './lib/storage.js';

export default function App() {
  const [model, setModel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [parsing, setParsing] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('overview');
  const [settings, setSettings] = useState({});

  // Restauration du dernier import (IndexedDB)
  useEffect(() => {
    (async () => {
      const [m, s] = await Promise.all([loadModel(), loadSettings()]);
      if (m) setModel(m);
      setSettings(s || {});
      setLoading(false);
    })();
  }, []);

  const ingest = useCallback(async (files) => {
    setError(null);
    setParsing(true);
    setProgress({ phase: 'read', detail: '' });
    try {
      const raw = await readDrop(files, setProgress);
      setProgress({ phase: 'parse', detail: 'normalisation…' });
      // Laisse le temps au skeleton de s'afficher
      await new Promise((r) => setTimeout(r, 60));
      const built = buildModel(raw);
      if (
        built.meta.counts.activities === 0 &&
        built.meta.counts.days === 0 &&
        built.meta.counts.sleep === 0
      ) {
        throw new Error(
          "Aucune donnée exploitable trouvée. Vérifie que c'est bien l'export Samsung Health (fichiers com.samsung.* ou le ZIP complet).",
        );
      }
      setModel(built);
      setTab('overview');
      await saveModel(built);
    } catch (e) {
      setError(e.message || 'Échec de l\'import.');
    } finally {
      setParsing(false);
      setProgress(null);
    }
  }, []);

  const loadDemo = useCallback(async () => {
    setError(null);
    setParsing(true);
    await new Promise((r) => setTimeout(r, 250));
    const demo = buildSampleModel();
    setModel(demo);
    setTab('overview');
    setParsing(false);
    // on ne persiste pas la démo
  }, []);

  const reset = useCallback(async () => {
    await clearModel();
    setModel(null);
    setTab('overview');
  }, []);

  const onSaveSettings = useCallback((s) => {
    setSettings(s);
    saveSettings(s);
  }, []);

  // Réimport : ouvre un sélecteur de fichier
  const reimport = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.zip,.csv';
    input.multiple = true;
    input.onchange = () => {
      const files = Array.from(input.files || []);
      if (files.length) ingest(files);
    };
    input.click();
  }, [ingest]);

  if (loading) {
    return (
      <>
        <Background />
        <div className="flex min-h-screen items-center justify-center">
          <motion.div
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.4, repeat: Infinity }}
            className="font-display text-sm tracking-[0.3em] text-white/40"
          >
            COCKPIT
          </motion.div>
        </div>
      </>
    );
  }

  // Aucune donnée -> empty state (sauf si en cours de parsing initial)
  if (!model && !parsing) {
    return (
      <>
        <Background />
        <div className="relative z-10">
          {error && <TopError error={error} onClose={() => setError(null)} />}
          <EmptyState onFiles={ingest} onDemo={loadDemo} />
        </div>
      </>
    );
  }

  return (
    <>
      <Background />
      <div className="relative z-10 flex min-h-screen">
        {model && (
          <Sidebar
            active={tab}
            onChange={setTab}
            onReimport={reimport}
            onReset={reset}
            demo={model.meta?.demo}
          />
        )}

        <main className="flex-1 px-4 py-6 sm:px-8 lg:px-10">
          <div className="mx-auto max-w-6xl">
            {error && <TopError error={error} onClose={() => setError(null)} />}

            {parsing ? (
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="h-2 w-2 animate-ping rounded-full bg-lime" />
                  <span className="num text-sm text-white/60">
                    {progress?.phase === 'unzip'
                      ? `Décompression… ${progress.detail}`
                      : progress?.phase === 'parse'
                      ? 'Analyse & normalisation…'
                      : 'Lecture des fichiers…'}
                  </span>
                </div>
                <SkeletonGrid />
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={tab}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3 }}
                >
                  {tab === 'overview' && <Overview model={model} />}
                  {tab === 'performance' && <Performance model={model} />}
                  {tab === 'sleep' && <Sleep model={model} />}
                  {tab === 'correlations' && <Correlations model={model} />}
                  {tab === 'ai' && (
                    <AIPanel model={model} settings={settings} onSaveSettings={onSaveSettings} />
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </main>
      </div>
    </>
  );
}

function TopError({ error, onClose }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-6 flex items-start gap-3 rounded-xl border border-magenta/30 bg-magenta/[0.06] p-4"
    >
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-magenta" />
      <div className="flex-1 text-sm text-white/80">{error}</div>
      <button onClick={onClose} className="text-white/40 hover:text-white">
        ✕
      </button>
    </motion.div>
  );
}
