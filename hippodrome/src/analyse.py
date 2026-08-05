"""Analyse d'une course : marché (marge retirée), forme, tendance des cotes."""

import re

# Poids du score final. La probabilité de marché domine : le marché mutuel
# agrège plus d'information que la seule musique.
POIDS_MARCHE = 0.60
POIDS_FORME = 0.25
POIDS_TENDANCE = 0.15

_TOKEN = re.compile(r"(\d{1,2}|[DTAR0])([amshcp])", re.IGNORECASE)


def parse_musique(musique):
    """Retourne la liste des performances récentes, la plus récente d'abord.
    'D' = disqualifié, 0 = non placé (10e+), sinon la place."""
    perfs = []
    for m in _TOKEN.finditer(re.sub(r"\(\d+\)", " ", musique or "")):
        v = m.group(1).upper()
        if v in ("D", "T", "A", "R"):
            perfs.append("D")
        else:
            perfs.append(int(v))
    return perfs


def score_forme(musique, n=5):
    """Score 0..1 privilégiant la régularité dans les 3 premiers sur les n
    dernières sorties. Une disqualification récente pèse lourd (trot)."""
    perfs = parse_musique(musique)[:n]
    if not perfs:
        return 0.35  # inconnu : neutre bas (rentrée, débutant)
    pts = 0.0
    for i, p in enumerate(perfs):
        poids = 1.0 - 0.15 * i  # les courses récentes comptent plus
        if p == "D":
            pts -= 0.6 * poids
        elif p == 1:
            pts += 1.0 * poids
        elif p in (2, 3):
            pts += 0.9 * poids  # quasi autant qu'une victoire pour un pari podium
        elif p in (4, 5):
            pts += 0.45 * poids
        elif p == 0:
            pts -= 0.15 * poids
        else:
            pts += 0.1 * poids
    maxi = sum(1.0 - 0.15 * i for i in range(len(perfs)))
    return max(0.0, min(1.0, 0.5 + 0.5 * pts / maxi))


def probas_marche(rapports):
    """Probabilités implicites nettes : 1/cote normalisée pour retirer la
    marge de l'opérateur. Utilise la cote directe, sinon la référence."""
    inv = {}
    for r in rapports["rapportsParticipant"]:
        cote = r.get("rapportDirect") or r.get("rapportReference")
        if cote:
            inv[r["numPmu"]] = 1.0 / cote
    total = sum(inv.values()) or 1.0
    return {num: v / total for num, v in inv.items()}


def tendance_cote(r):
    """>0 si la cote raccourcit (argent qui rentre), <0 si elle dérive."""
    ref, direct = r.get("rapportReference"), r.get("rapportDirect")
    if not ref or not direct:
        return 0.0
    return max(-1.0, min(1.0, (ref - direct) / ref))


def analyser(participants, rapports):
    """Combine marché + forme + tendance. Retourne la liste triée par score
    décroissant, avec une proba podium estimée par cheval."""
    marche = probas_marche(rapports)
    raps = {r["numPmu"]: r for r in rapports["rapportsParticipant"]}
    partants = [p for p in participants if p.get("statut") == "PARTANT"]
    non_partants = [p for p in participants if p.get("statut") != "PARTANT"]

    rows = []
    for p in partants:
        num = p["numPmu"]
        r = raps.get(num, {})
        forme = score_forme(p.get("musique"))
        tend = tendance_cote(r)
        deferre = p.get("deferre") or ""
        bonus_deferre = 0.03 if "ANTERIEURS_POSTERIEURS" in deferre else 0.0
        score = (
            POIDS_MARCHE * marche.get(num, 0.0)
            + POIDS_FORME * forme * 0.30  # ramené à l'échelle des probas
            + POIDS_TENDANCE * max(0.0, tend) * 0.30
            + bonus_deferre
        )
        rows.append(
            {
                "num": num,
                "nom": p["nom"],
                "driver": p.get("driver"),
                "musique": p.get("musique"),
                "deferre": deferre,
                "cote_ouverture": r.get("rapportReference"),
                "cote_directe": r.get("rapportDirect"),
                "tendance": tend,
                "proba_marche": marche.get(num, 0.0),
                "forme": forme,
                "score": score,
            }
        )

    rows.sort(key=lambda x: x["score"], reverse=True)

    # Proba podium approchée : 3 places à prendre, proba gagnant nette comme
    # base, écrasée vers le haut (un 2e favori gagne moins mais est souvent placé).
    for row in rows:
        row["proba_podium"] = min(0.92, 3.0 * row["proba_marche"] ** 0.85)

    # "Base solide" si le n°1 du scoring domine nettement le marché.
    base_solide = None
    if len(rows) >= 2 and rows[0]["proba_marche"] >= 2.0 * rows[1]["proba_marche"]:
        base_solide = rows[0]

    return {"rows": rows, "non_partants": non_partants, "base_solide": base_solide}
