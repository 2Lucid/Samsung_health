import React from 'react';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Gauge,
  Moon,
  Link2,
  Sparkles,
  Activity,
  RefreshCw,
  Trash2,
} from 'lucide-react';

const NAV = [
  { id: 'overview', label: "Vue d'ensemble", icon: LayoutDashboard },
  { id: 'performance', label: 'Performance', icon: Gauge },
  { id: 'sleep', label: 'Sommeil', icon: Moon },
  { id: 'correlations', label: 'Corrélations', icon: Link2 },
  { id: 'ai', label: 'Analyse IA', icon: Sparkles },
];

export default function Sidebar({ active, onChange, onReimport, onReset, demo }) {
  return (
    <>
      {/* Desktop : barre latérale */}
      <aside className="sticky top-0 z-20 hidden h-screen w-60 shrink-0 flex-col border-r border-white/[0.06] bg-void-900/70 px-4 py-6 backdrop-blur-xl lg:flex">
        <div className="mb-8 flex items-center gap-2 px-2">
          <Activity className="h-6 w-6 text-lime text-glow-lime" strokeWidth={2.5} />
          <span className="font-display text-lg font-bold tracking-tight">COCKPIT</span>
        </div>

        <nav className="flex flex-1 flex-col gap-1">
          {NAV.map((item) => (
            <NavButton key={item.id} item={item} active={active} onChange={onChange} />
          ))}
        </nav>

        {demo && (
          <div className="mb-3 rounded-lg border border-cyan/20 bg-cyan/[0.05] px-3 py-2 text-[11px] text-cyan">
            Mode démo — données fictives
          </div>
        )}

        <div className="space-y-1 border-t border-white/[0.06] pt-3">
          <button
            onClick={onReimport}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-white/55 transition hover:bg-white/5 hover:text-white"
          >
            <RefreshCw className="h-4 w-4" /> Réimporter
          </button>
          <button
            onClick={onReset}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-white/55 transition hover:bg-magenta/10 hover:text-magenta"
          >
            <Trash2 className="h-4 w-4" /> Effacer les données
          </button>
          <p className="px-3 pt-2 text-[10px] leading-relaxed text-white/25">
            100% local · tes données ne quittent jamais cet appareil
          </p>
        </div>
      </aside>

      {/* Mobile : nav top sticky */}
      <nav className="sticky top-0 z-30 flex items-center gap-1 overflow-x-auto border-b border-white/[0.06] bg-void-900/85 px-3 py-2 backdrop-blur-xl lg:hidden">
        <div className="mr-2 flex items-center gap-1.5">
          <Activity className="h-5 w-5 text-lime" strokeWidth={2.5} />
          <span className="font-display text-sm font-bold">COCKPIT</span>
        </div>
        {NAV.map((item) => (
          <button
            key={item.id}
            onClick={() => onChange(item.id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              active === item.id ? 'bg-lime/10 text-lime' : 'text-white/50'
            }`}
          >
            <item.icon className="h-3.5 w-3.5" />
            {item.label}
          </button>
        ))}
      </nav>
    </>
  );
}

function NavButton({ item, active, onChange }) {
  const isActive = active === item.id;
  return (
    <button
      onClick={() => onChange(item.id)}
      className={`relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
        isActive ? 'text-white' : 'text-white/45 hover:text-white/80'
      }`}
    >
      {isActive && (
        <motion.span
          layoutId="nav-active"
          className="absolute inset-0 rounded-lg bg-white/[0.06]"
          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
        />
      )}
      <item.icon
        className={`relative z-10 h-4 w-4 ${isActive ? 'text-lime' : ''}`}
        strokeWidth={2.2}
      />
      <span className="relative z-10">{item.label}</span>
    </button>
  );
}
