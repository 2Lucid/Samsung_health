"""Mise en forme du pronostic en markdown (format 'podium')."""

import datetime as dt


def _cote(v):
    return f"{v:g}" if v else "?"


def generer(reunion_info, course_info, analyse):
    rows = analyse["rows"]
    lignes = []
    hippo = reunion_info["hippodrome"]["libelleLong"]
    heure = dt.datetime.fromtimestamp(course_info["heureDepart"] / 1000)
    lignes.append(
        f"# R{reunion_info['numOfficiel']}C{course_info['numOrdre']} — "
        f"{course_info['libelle']} ({hippo})"
    )
    lignes.append(
        f"{course_info['discipline']} · {course_info['distance']} m · "
        f"{course_info['nombreDeclaresPartants']} partants · départ {heure:%H:%M} UTC"
    )
    lignes.append(f"\n_Cotes PMU relevées le {dt.datetime.now():%d/%m/%Y à %H:%M} UTC "
                  "(pari mutuel : elles bougent jusqu'au départ)._\n")

    if analyse["non_partants"]:
        np = ", ".join(f"{p['numPmu']} {p['nom']}" for p in analyse["non_partants"])
        lignes.append(f"**⚠️ NON-PARTANTS : {np}**\n")
    else:
        lignes.append("**Aucun non-partant déclaré.**\n")

    lignes.append("## Partants (triés par score)\n")
    lignes.append("| N° | Cheval | Driver | Musique | Déferré | Ouv. | Direct | Proba nette | Podium est. |")
    lignes.append("|---|---|---|---|---|---|---|---|---|")
    for r in rows:
        fleche = "↘" if r["tendance"] > 0.15 else ("↗" if r["tendance"] < -0.15 else "→")
        lignes.append(
            f"| {r['num']} | {r['nom']} | {r['driver'] or '?'} | {r['musique'] or '?'} | "
            f"{'oui' if 'DEFERRE' in r['deferre'] else '-'} | {_cote(r['cote_ouverture'])} | "
            f"{_cote(r['cote_directe'])} {fleche} | {r['proba_marche']:.0%} | {r['proba_podium']:.0%} |"
        )

    lignes.append("\n## Sélection podium (ordre de confiance)\n")
    for i, r in enumerate(rows[:3], 1):
        lignes.append(
            f"{i}. **{r['num']} {r['nom']}** — proba podium ≈ {r['proba_podium']:.0%} "
            f"(marché net {r['proba_marche']:.0%}, forme {r['forme']:.0%}"
            + (f", cote raccourcie de {_cote(r['cote_ouverture'])} à {_cote(r['cote_directe'])}"
               if r["tendance"] > 0.15 else "")
            + ")"
        )
    if len(rows) >= 4:
        r = rows[3]
        lignes.append(f"\n**Roue de secours : {r['num']} {r['nom']}** "
                      f"(podium est. {r['proba_podium']:.0%})")

    if analyse["base_solide"]:
        b = analyse["base_solide"]
        lignes.append(f"\n💪 **Base solide : {b['num']} {b['nom']}** — le marché le met "
                      f"à {b['proba_marche']:.0%} net, plus du double du 2e choix.")

    derives = [r for r in rows[:6] if r["tendance"] < -0.20]
    if derives:
        lignes.append("\n## À éviter / méfiance")
        for r in derives:
            lignes.append(f"- {r['num']} {r['nom']} : cote en forte dérive "
                          f"({_cote(r['cote_ouverture'])} → {_cote(r['cote_directe'])}), "
                          "l'argent le délaisse.")

    top3 = sum(r["proba_marche"] for r in rows[:3])
    conf = "élevé" if top3 > 0.60 else ("moyen" if top3 > 0.45 else "faible")
    lignes.append(f"\n**Confiance globale : {conf}** (le trio de tête concentre "
                  f"{top3:.0%} des probabilités nettes du marché)."
                  + (" Course ouverte : misez petit ou passez." if conf == "faible" else ""))
    lignes.append("\n_18+ · Jouez responsable · joueurs-info-service.fr (09 74 75 13 13)_")
    return "\n".join(lignes)
