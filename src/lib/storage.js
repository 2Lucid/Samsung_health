import { get, set, del } from 'idb-keyval';

// Persistance du dernier import dans IndexedDB.
// On stocke le modèle interne déjà parsé (les jsons peuvent être volumineux,
// on les conserve aussi pour les graphes granulaires).

const MODEL_KEY = 'shc:model';
const SETTINGS_KEY = 'shc:settings';

export async function saveModel(model) {
  try {
    await set(MODEL_KEY, model);
    return true;
  } catch (e) {
    console.warn('Sauvegarde IndexedDB échouée', e);
    return false;
  }
}

export async function loadModel() {
  try {
    return (await get(MODEL_KEY)) || null;
  } catch {
    return null;
  }
}

export async function clearModel() {
  await del(MODEL_KEY);
}

// Réglages (clé API, modèle IA) — la clé API reste locale (jamais committée).
export async function saveSettings(s) {
  try {
    await set(SETTINGS_KEY, s);
  } catch {
    /* ignore */
  }
}

export async function loadSettings() {
  try {
    return (await get(SETTINGS_KEY)) || {};
  } catch {
    return {};
  }
}
