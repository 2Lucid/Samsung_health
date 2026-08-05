# Pronostics Hippodrome — générateur & poster automatique

Projet pour générer automatiquement un pronostic "podium" (3 chevaux les plus
probables de finir dans les 3 premiers) sur n'importe quelle course PMU, et le
**poster automatiquement** sur Telegram et/ou Discord.

⚠️ Réservé aux personnes majeures (18+). Les paris hippiques comportent un
risque de perte. Jouez de façon responsable — aucune méthode ne garantit un gain.

## Ce que fait le projet

1. **Récupération des données en direct** via l'API publique PMU
   (`online.turfinfo.api.pmu.fr`) : partants, non-partants, déferrages,
   musiques, gains, cotes d'ouverture et cotes en direct avec tendance.
2. **Analyse** :
   - probabilités implicites du marché, **marge de l'opérateur retirée** ;
   - score de régularité de la musique (un cheval 2e-3e-2e vaut mieux pour un
     pari podium qu'un cheval qui alterne 1er et disqualifié) ;
   - pénalité disqualifications récentes, bonus déferrage 4 pieds ;
   - détection de "l'argent intelligent" (cote qui raccourcit fortement entre
     l'ouverture et le direct).
3. **Rapport** au format standard : tableau des partants, 3 sélections avec
   arguments chiffrés et risque principal, probabilités podium, roue de
   secours, chevaux évités, niveau de confiance global.
4. **Publication automatique** sur Telegram (bot) et/ou Discord (webhook),
   ou simple sortie fichier/console.

## Installation

```bash
cd hippodrome
pip install -r requirements.txt
```

## Utilisation

```bash
# Pronostic de la course R6 C4 du jour, affiché en console
python main.py --reunion 6 --course 4

# Une date précise (JJMMAAAA)
python main.py --date 05082026 --reunion 6 --course 4

# Plusieurs courses d'un coup
python main.py --reunion 6 --courses 4,5,6

# Poster sur Telegram et Discord
python main.py --reunion 6 --courses 4,5,6 --post telegram,discord

# Sauvegarder le rapport en markdown
python main.py --reunion 6 --course 4 --out rapports/
```

## Configuration des canaux de publication

Variables d'environnement (ou fichier `.env`) :

| Variable | Rôle |
|---|---|
| `TELEGRAM_BOT_TOKEN` | Token du bot Telegram (via @BotFather) |
| `TELEGRAM_CHAT_ID` | ID du chat/canal où poster |
| `DISCORD_WEBHOOK_URL` | URL du webhook Discord |

## Automatisation (GitHub Actions)

Le workflow `.github/workflows/pronostics.yml` permet :
- un déclenchement **manuel** (workflow_dispatch) avec choix de la
  réunion/course ;
- un déclenchement **planifié** (cron) — décommentez et ajustez l'horaire pour
  poster automatiquement avant vos réunions habituelles.

Ajoutez `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` et/ou `DISCORD_WEBHOOK_URL`
dans les *secrets* du dépôt GitHub.

## Limites connues

- L'API PMU ne publie pas les cotes "placé" en direct longtemps avant le
  départ : les probabilités podium sont dérivées des cotes gagnant.
- Les cotes Betfair/bookmakers étrangers ne sont pas intégrées (pas d'API
  publique gratuite fiable) — comparez manuellement si besoin.
- L'analyse est heuristique : elle croise marché + forme, elle ne remplace pas
  la lecture du programme (état de la piste, incidents de dernière minute).
