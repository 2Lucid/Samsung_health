// Helpers de formatage FR

export function fmtNum(n, decimals = 0) {
  if (n == null || Number.isNaN(n)) return '—';
  return n.toLocaleString('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function fmtKm(km) {
  if (km == null) return '—';
  return km >= 100 ? fmtNum(km, 0) : fmtNum(km, 1);
}

export function fmtDuration(min) {
  if (min == null) return '—';
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (h === 0) return `${m}min`;
  return `${h}h${String(m).padStart(2, '0')}`;
}

export function fmtPace(minPerKm) {
  if (minPerKm == null || !Number.isFinite(minPerKm)) return '—';
  const m = Math.floor(minPerKm);
  const s = Math.round((minPerKm - m) * 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function fmtDate(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function fmtDateShort(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
}

export function fmtSigned(pct) {
  if (pct == null || !Number.isFinite(pct)) return '—';
  const r = Math.round(pct);
  return `${r > 0 ? '+' : ''}${r}%`;
}

export function fmtHour(h) {
  if (h == null) return '—';
  const hh = Math.floor(h) % 24;
  const mm = Math.round((h - Math.floor(h)) * 60);
  return `${String(hh).padStart(2, '0')}h${String(mm).padStart(2, '0')}`;
}

export const SPORT_ICONS = {
  run: '🏃',
  bike: '🚴',
  swim: '🏊',
  hike: '🥾',
  strength: '🏋️',
  walk: '🚶',
  yoga: '🧘',
  other: '⚡',
};
