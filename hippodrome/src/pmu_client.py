"""Client minimal pour l'API publique PMU (online.turfinfo.api.pmu.fr)."""

import datetime as dt

import requests

BASE = "https://online.turfinfo.api.pmu.fr/rest/client/1"
HEADERS = {"Accept": "application/json", "User-Agent": "pronostics-hippodrome/1.0"}
TIMEOUT = 20


def _get(path):
    r = requests.get(f"{BASE}{path}", headers=HEADERS, timeout=TIMEOUT)
    r.raise_for_status()
    return r.json()


def date_du_jour():
    """Date au format JJMMAAAA attendu par l'API."""
    return dt.date.today().strftime("%d%m%Y")


def programme(date):
    return _get(f"/programme/{date}")


def course_info(date, reunion, course):
    prog = programme(date)
    for r in prog["programme"]["reunions"]:
        if r["numOfficiel"] == reunion:
            for c in r.get("courses", []):
                if c["numOrdre"] == course:
                    return r, c
    raise ValueError(f"Course R{reunion}C{course} introuvable le {date}")


def participants(date, reunion, course):
    return _get(f"/programme/{date}/R{reunion}/C{course}/participants")["participants"]


def cotes_gagnant(date, reunion, course):
    """Rapports Simple Gagnant : cote de référence (ouverture), cote directe,
    tendance, favori."""
    return _get(f"/programme/{date}/R{reunion}/C{course}/rapports/E_SIMPLE_GAGNANT")
