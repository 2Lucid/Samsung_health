import React from 'react';
import { motion } from 'framer-motion';
import { Activity, ShieldCheck, Sparkles, PlayCircle } from 'lucide-react';
import Dropzone from './Dropzone.jsx';

export default function EmptyState({ onFiles, onDemo }) {
  return (
    <div className="mx-auto flex min-h-[80vh] max-w-3xl flex-col items-center justify-center px-6 py-16">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="w-full text-center"
      >
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/60">
          <ShieldCheck className="h-3.5 w-3.5 text-lime" />
          Tes données restent sur ton appareil
        </div>

        <div className="mb-3 flex items-center justify-center gap-3">
          <Activity className="h-9 w-9 text-lime text-glow-lime" strokeWidth={2.5} />
          <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
            COCKPIT
          </h1>
        </div>
        <p className="mx-auto mb-10 max-w-md text-balance text-white/50">
          Ton tableau de bord de performance, alimenté par ton export Samsung Health.
          Tout est calculé localement, dans ton navigateur.
        </p>

        <Dropzone onFiles={onFiles} />

        <div className="mt-6 flex flex-col items-center gap-4">
          <button
            onClick={onDemo}
            className="group inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white/80 transition hover:border-cyan/40 hover:text-white"
          >
            <PlayCircle className="h-4 w-4 text-cyan" />
            Voir une démo (données fictives)
          </button>

          <div className="mt-6 grid w-full grid-cols-1 gap-3 text-left sm:grid-cols-3">
            <Feature icon={Activity} title="Télémétrie" text="Volumes, charge, FC, allure, zones." />
            <Feature icon={Sparkles} title="Analyse IA" text="Un coach qui lit tes stats agrégées." />
            <Feature icon={ShieldCheck} title="100% privé" text="Aucune donnée brute n'est envoyée." />
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function Feature({ icon: Icon, title, text }) {
  return (
    <div className="glass p-4">
      <Icon className="mb-2 h-5 w-5 text-lime" />
      <div className="font-display text-sm font-semibold">{title}</div>
      <div className="mt-1 text-xs text-white/45">{text}</div>
    </div>
  );
}
