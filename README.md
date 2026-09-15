# 🏎️ COCKPIT — Dashboard Samsung Health

Un tableau de bord sportif personnel **« cockpit de performance / télémétrie nocturne »** qui lit ton
export **Samsung Health** et le transforme en une web app sombre, animée et cinématique.

> **100 % côté navigateur.** Tes données ne quittent jamais ton appareil. Aucun backend, aucune API maison.
> Seul un **résumé statistique agrégé** (JSON compact) est envoyé au LLM — et uniquement si tu actives l'analyse IA.

---

## ✨ Fonctionnalités

**Vue d'ensemble (hero + bento grid)**
- Gros chiffres animés (count-up) : distance / temps / calories / séances — 7j · 30j · année · all-time
- Comparatif vs période précédente (flèche + %)
- Heatmap calendrier des jours actifs (façon contributions GitHub)
- Records perso (meilleure semaine, plus longue séance, plus gros dénivelé, meilleure allure…) + confettis
- Répartition par sport, volume hebdomadaire

**Analyse de perf**
- Charge d'entraînement façon TrainingPeaks : **forme / fatigue / fraîcheur (CTL / ATL / TSB)**
- **Ratio aigu:chronique (ACWR)** avec alerte surentraînement
- Temps passé par **zone de FC** + distribution
- Tendance **FC de repos** (proxy de récupération)
- **Comparaison de 2 séances** côte à côte (FC superposée depuis `jsons/`)

**Sommeil & récup**
- Durée, efficacité, stades de sommeil, régularité du coucher
- Croisement **sommeil ↔ perf du lendemain**

**Corrélations**
- Poids ↔ charge · FC de repos ↔ charge récente · sommeil ↔ allure (coefficient de Pearson)

**Analyse IA (« ton coach »)**
- Calcule d'abord des stats agrégées côté client, puis envoie un **résumé JSON compact** à un LLM
- System prompt de coach sportif (charge, fatigue, progression, recos, estimation de perf)
- Réponse en streaming avec **animation de frappe**

---

## 🚀 Lancer en local

```bash
npm install
npm run dev
```

Puis ouvre http://localhost:5173.

```bash
npm run build     # build de production dans dist/
npm run preview   # prévisualise le build
```

---

## 📦 Comment obtenir ton export Samsung Health

1. Application **Samsung Health** → **Paramètres** → **Télécharger les données personnelles**
2. Tu récupères un dossier / ZIP contenant une floppée de CSV `com.samsung.health.*` /
   `com.samsung.shealth.*` + un dossier `jsons/`.
3. Glisse le **ZIP** entier ou les **CSV en vrac** dans la zone de dépôt.
   - Pour les courbes FC intra-séance, glisse aussi le dossier `jsons/` (bouton « Choisir un dossier »).

Le dernier import est **persisté en IndexedDB** : pas besoin de re-téléverser à chaque ouverture.
Boutons « Réimporter » et « Effacer les données » dans la barre latérale.

---

## 🧠 Activer l'analyse IA

L'app appelle l'API Anthropic **directement depuis ton navigateur** (header
`anthropic-dangerous-direct-browser-access`). Dans l'onglet **Analyse IA** :

1. Colle ta clé API Anthropic (console.anthropic.com → API Keys). Elle reste **locale** (IndexedDB).
2. Choisis le modèle (défaut : `claude-opus-4-8`).
3. Lance une analyse rapide ou pose une question libre.

> ⚠️ Une clé API dans le navigateur est exposée au code client. Utilise une clé dédiée / restreinte,
> ou pour un usage partagé, mets en place un proxy serveur (hors scope de cette app 100 % client-side).

---

## 🔧 Le parser Samsung Health (les 3 pièges)

Le format Samsung a des pièges, gérés dans `src/lib/parser.js` :

1. **1re ligne = métadonnées** (type + version). Le vrai header est sur la 2e ligne → on la saute
   (détection automatique par comparaison du nombre de colonnes).
2. **Colonnes préfixées** `com.samsung.(s)health.*` → normalisées (suffixe seul).
3. **Fichiers manquants** → dégradation propre : chaque parseur renvoie `[]`, et l'UI masque la carte
   correspondante au lieu de planter.

Timestamps gérés : epoch en ms **et** format `YYYY-MM-DD HH:MM:SS.SSS`.

---

## 🏗️ Stack

React + Vite · Tailwind CSS · Framer Motion · Recharts · JSZip · PapaParse · Lucide · idb-keyval ·
canvas-confetti. Polices : Space Grotesk (display) + JetBrains Mono (chiffres / télémétrie).

```
src/
├── lib/        parser, modèle interne, stats (CTL/ATL/TSB, zones, records…), IA, storage, sample
├── hooks/      useCountUp
├── components/ Background, BentoCard, StatBig, Heatmap, charts, Dropzone, Sidebar…
│   └── sections/  Overview · Performance · Sleep · Correlations · AIPanel
└── App.jsx     orchestration : ingestion, persistance, navigation
```

---

## 🔒 Confidentialité

- Aucune donnée brute n'est envoyée nulle part.
- L'IA ne reçoit qu'un résumé agrégé (volumes, tendances, charge, moyennes) — visible dans l'onglet IA.
- Clé API et données stockées **localement** (IndexedDB). « Effacer les données » nettoie tout.

---

## 🏛️ Bonus — Lycée Stanislas (Cannes) en 3D

Une page autonome, sans rapport avec Samsung Health, qui reconstitue le campus de l'Institut Stanislas
de Cannes en 3D (Three.js) : bâtiment historique « Chaminade » (1870/1885) avec ses avant-corps et toits
en pavillon, chapelle de 1882 à chœur polygonal, cour d'honneur plantée de platanes, palmiers, et les
bâtiments récents extrudés depuis les emprises OpenStreetMap.

- Fichier : `public/lycee-stanislas-3d.html` (ouvrable directement dans un navigateur, ou via
  http://localhost:5173/lycee-stanislas-3d.html avec `npm run dev`)
- Interactions : glisser pour tourner, molette / pincement pour zoomer, clic droit pour déplacer,
  clic sur un bâtiment pour sa fiche, curseur d'heure pour la lumière, points de vue prédéfinis.
- Sources : emprises et rues © contributeurs OpenStreetMap (ODbL) ; architecture d'après la notice
  Mérimée IA06000526. Hauteurs, décor et attribution des bâtiments récents sont indicatifs.
