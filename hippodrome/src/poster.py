"""Publication du pronostic : Telegram (bot) et Discord (webhook)."""

import os

import requests

TIMEOUT = 15


def poster_telegram(texte):
    token = os.environ.get("TELEGRAM_BOT_TOKEN")
    chat_id = os.environ.get("TELEGRAM_CHAT_ID")
    if not token or not chat_id:
        raise RuntimeError("TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID non définis")
    # Telegram limite un message à 4096 caractères : on découpe si besoin.
    for i in range(0, len(texte), 4000):
        r = requests.post(
            f"https://api.telegram.org/bot{token}/sendMessage",
            json={"chat_id": chat_id, "text": texte[i : i + 4000]},
            timeout=TIMEOUT,
        )
        r.raise_for_status()


def poster_discord(texte):
    url = os.environ.get("DISCORD_WEBHOOK_URL")
    if not url:
        raise RuntimeError("DISCORD_WEBHOOK_URL non défini")
    # Discord limite à 2000 caractères par message.
    for i in range(0, len(texte), 1900):
        r = requests.post(url, json={"content": texte[i : i + 1900]}, timeout=TIMEOUT)
        r.raise_for_status()


CANAUX = {"telegram": poster_telegram, "discord": poster_discord}


def poster(texte, canaux):
    erreurs = []
    for nom in canaux:
        fn = CANAUX.get(nom.strip().lower())
        if not fn:
            erreurs.append(f"canal inconnu : {nom}")
            continue
        try:
            fn(texte)
            print(f"[ok] posté sur {nom}")
        except Exception as e:  # un canal en échec ne bloque pas les autres
            erreurs.append(f"{nom} : {e}")
    for e in erreurs:
        print(f"[erreur] {e}")
    return not erreurs
