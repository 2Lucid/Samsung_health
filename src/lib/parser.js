import JSZip from 'jszip';
import Papa from 'papaparse';

/**
 * Ingestion d'un export Samsung Health.
 *
 * Gère les 3 pièges du format :
 *  1. La 1re ligne de la plupart des CSV est une ligne de métadonnées
 *     (type + version). Le vrai header est sur la 2e ligne -> on skip la 1re.
 *  2. Les colonnes sont préfixées par com.samsung.health.* / com.samsung.shealth.*
 *     -> on normalise.
 *  3. Tous les fichiers ne sont pas forcément présents -> on dégrade proprement,
 *     chaque parseur renvoie [] plutôt que de planter.
 */

// ----------------------------------------------------------------------------
// Lecture brute : ZIP ou liste de fichiers
// ----------------------------------------------------------------------------

/**
 * @param {File[]} files Fichiers déposés (un .zip, ou des .csv + dossier jsons)
 * @returns {Promise<{csv: Record<string,string>, jsons: Record<string,string>}>}
 *   csv : map nom-de-fichier-normalisé -> contenu texte
 *   jsons : map chemin relatif -> contenu texte
 */
export async function readDrop(files, onProgress = () => {}) {
  const csv = {};
  const jsons = {};

  const zipFile = files.find((f) => /\.zip$/i.test(f.name));

  if (zipFile) {
    onProgress({ phase: 'unzip', detail: zipFile.name });
    const zip = await JSZip.loadAsync(zipFile);
    const entries = Object.values(zip.files).filter((e) => !e.dir);
    let i = 0;
    for (const entry of entries) {
      i += 1;
      const name = entry.name;
      if (/\.csv$/i.test(name)) {
        csv[baseName(name)] = await entry.async('string');
      } else if (/\.json$/i.test(name) && /jsons?\//i.test(name)) {
        jsons[shortJsonKey(name)] = await entry.async('string');
      }
      if (i % 25 === 0) onProgress({ phase: 'unzip', detail: `${i}/${entries.length}` });
    }
  } else {
    // Fichiers en vrac : on lit tout ce qui ressemble à du CSV / JSON
    let i = 0;
    for (const f of files) {
      i += 1;
      onProgress({ phase: 'read', detail: `${i}/${files.length}` });
      if (/\.csv$/i.test(f.name)) {
        csv[baseName(f.name)] = await f.text();
      } else if (/\.json$/i.test(f.name)) {
        jsons[shortJsonKey(f.webkitRelativePath || f.name)] = await f.text();
      }
    }
  }

  return { csv, jsons };
}

function baseName(path) {
  return path.split('/').pop();
}

// Clé courte pour retrouver un json par son uuid/nom de fichier
function shortJsonKey(path) {
  return baseName(path).replace(/\.json$/i, '');
}

// ----------------------------------------------------------------------------
// Parsing CSV avec gestion du piège n°1 (ligne de métadonnées) + n°2 (préfixes)
// ----------------------------------------------------------------------------

/**
 * Parse un CSV Samsung Health.
 * Détecte automatiquement si la 1re ligne est une ligne de métadonnées
 * (très peu de colonnes / pas de virgules attendues) et la saute.
 */
export function parseCsv(text) {
  if (!text) return [];
  // Normalise les fins de ligne
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  if (lines.length < 2) return [];

  const firstCommas = (lines[0].match(/,/g) || []).length;
  const secondCommas = (lines[1].match(/,/g) || []).length;

  // Piège n°1 : la 1re ligne (métadonnées) a beaucoup moins de colonnes
  // que le vrai header de la 2e ligne.
  const skipFirst = firstCommas + 2 < secondCommas;

  const body = skipFirst ? lines.slice(1).join('\n') : text;

  const { data } = Papa.parse(body, {
    header: true,
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
    transformHeader: normalizeHeader, // Piège n°2 : on normalise les préfixes
  });

  return data.filter((row) => Object.keys(row).length > 0);
}

// Piège n°2 : retire le préfixe com.samsung.(s)health.<type>.
export function normalizeHeader(h) {
  if (!h) return h;
  let key = h.trim();
  // ex: com.samsung.health.exercise.start_time -> start_time
  //     com.samsung.shealth.activity.day_summary.step_count -> step_count
  const m = key.match(/^com\.samsung\.s?health\.[^.]+(?:\.[^.]+)*\.([a-z0-9_]+)$/i);
  if (m) return m[1];
  // certains champs gardent un préfixe court (ex: "com.samsung.health.exercise") seul
  return key;
}

// ----------------------------------------------------------------------------
// Identification des fichiers par "type" (indépendant du timestamp dans le nom)
// ----------------------------------------------------------------------------

export const FILE_PATTERNS = {
  exercise: /exercise(?!\.|_)/i, // com.samsung.shealth.exercise.<ts>.csv
  daySummary: /activity\.day_summary/i,
  sleep: /\.sleep\.\d/i, // com.samsung.shealth.sleep.<ts>.csv (pas sleep_stage)
  sleepStage: /sleep_stage/i,
  heartRate: /tracker\.heart_rate/i,
  stepCount: /(step_count|pedometer_step_count)\.\d/i,
  weight: /\.weight\.\d/i,
};

/** Renvoie le contenu texte du premier CSV correspondant à un pattern. */
export function findCsv(csvMap, pattern) {
  const key = Object.keys(csvMap).find((name) => pattern.test(name));
  return key ? csvMap[key] : null;
}

/** Renvoie tous les CSV correspondant (certains exports en ont plusieurs). */
export function findAllCsv(csvMap, pattern) {
  return Object.keys(csvMap)
    .filter((name) => pattern.test(name))
    .map((name) => csvMap[name]);
}
