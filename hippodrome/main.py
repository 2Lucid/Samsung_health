#!/usr/bin/env python3
"""Génère et poste un pronostic podium pour une ou plusieurs courses PMU.

Exemples :
    python main.py --reunion 6 --course 4
    python main.py --date 05082026 --reunion 6 --courses 4,5,6 --post telegram
"""

import argparse
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))

from src import analyse, pmu_client, poster, rapport


def run(date, reunion, course, canaux, out_dir):
    r_info, c_info = pmu_client.course_info(date, reunion, course)
    parts = pmu_client.participants(date, reunion, course)
    cotes = pmu_client.cotes_gagnant(date, reunion, course)
    resultat = analyse.analyser(parts, cotes)
    texte = rapport.generer(r_info, c_info, resultat)

    print(texte)
    if out_dir:
        out = pathlib.Path(out_dir)
        out.mkdir(parents=True, exist_ok=True)
        chemin = out / f"{date}-R{reunion}C{course}.md"
        chemin.write_text(texte, encoding="utf-8")
        print(f"\n[ok] rapport écrit : {chemin}")
    if canaux:
        poster.poster(texte, canaux)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--date", default=None, help="JJMMAAAA (défaut : aujourd'hui)")
    p.add_argument("--reunion", type=int, required=True, help="numéro de réunion (ex: 6)")
    p.add_argument("--course", type=int, help="numéro de course (ex: 4)")
    p.add_argument("--courses", help="plusieurs courses, ex: 4,5,6")
    p.add_argument("--post", help="canaux de publication : telegram,discord")
    p.add_argument("--out", help="dossier où sauvegarder les rapports .md")
    args = p.parse_args()

    if not args.course and not args.courses:
        p.error("précisez --course ou --courses")

    date = args.date or pmu_client.date_du_jour()
    courses = [int(c) for c in args.courses.split(",")] if args.courses else [args.course]
    canaux = args.post.split(",") if args.post else []

    for c in courses:
        try:
            run(date, args.reunion, c, canaux, args.out)
        except Exception as e:
            print(f"[erreur] R{args.reunion}C{c} : {e}", file=sys.stderr)
        print("\n" + "=" * 70 + "\n")


if __name__ == "__main__":
    main()
