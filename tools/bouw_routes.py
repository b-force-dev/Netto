#!/usr/bin/env python3
"""Maak de vaste GitHub Pages-ingangen voor Netto zonder kopieën in Git te bewaren.

Per route komt er een eigen index.html met eigen titel, beschrijving en
canonical-adres (zie seo.py). Daarnaast schrijft dit script robots.txt,
sitemap.xml en 404.html in de gepubliceerde map.
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import date, timedelta
from html import escape
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import seo  # noqa: E402  (zoekmachinegegevens en het enige site-adres)


ROOT = Path(__file__).resolve().parents[1]

# Adressen van de site zelf, met de instelling die site/address.js uitleest.
SITE_ROUTES = {
    "daily": "daily=", "daily-archive": "page=calendar", "leaderboard": "page=leaderboard",
    "stats": "page=stats", "settings": "page=settings", "how-to-play": "page=how", "about": "page=about",
    "submit-question": "page=submit", "practice": "practice=", "account": "page=account", "privacy": "page=privacy",
}
# Netto Classic is dicht sinds december 2026. Oude links openen de startpagina;
# die stuurt links uit wachtwoordmails door naar de admin. De losse puzzelnummers
# van Classic vangt 404.html op.
MOVED_FILES = ("classic.html", "stats.html")
MOVED = (
    "classic", "puzzles", "connections", "connections/chains", "race", "race/online", "live-rounds",
    "photo-credits", "openaec",
)
CLASSIC_START, SITE_START = date(2026, 9, 21), date(2026, 12, 27)


def days(first: date, last: date) -> list[date]:
    return [first + timedelta(days=n) for n in range((last - first).days + 1)]


def site_routes() -> dict[str, str]:
    items = dict(SITE_ROUTES)
    for day in days(SITE_START, date.today() + timedelta(days=366)):
        items[f"daily/{day.strftime('%y-%m-%d')}"] = f"daily={day.isoformat()}"
    return items


def moved_routes() -> list[str]:
    old = [f"daily/{day.strftime('%y-%m-%d')}" for day in days(CLASSIC_START, SITE_START - timedelta(days=1))]
    return [*MOVED, *old]


def moved_page(depth: int) -> str:
    target = "../" * depth or "./"
    return (
        f'<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n<title>Netto</title>\n'
        f'<meta name="robots" content="noindex, follow">\n'
        f'<script>location.replace({json.dumps(target)} + location.search + location.hash)</script>\n'
        f'</head>\n<body><a href="{target}">Netto</a></body>\n</html>\n'
    )


def make_entry(source: str, route: str, setting: str = "") -> str:
    depth = route.count("/") + 1
    base = "../" * depth
    if "<head>" not in source:
        raise ValueError("De HTML-pagina heeft geen head-element")
    if route != "admin":
        source = seo.apply_seo(source, route)
    eol = "\r\n" if "\r\n" in source else "\n"
    extra = f'{eol}<meta name="netto-route" content="{escape(setting, quote=True)}">' if setting else ""
    return source.replace("<head>", f'<head>{eol}<base href="{base}">{extra}', 1)


def read(path: Path) -> str:
    # Bytes, zodat de regeleindes van het bronbestand ongewijzigd blijven.
    return path.read_bytes().decode("utf-8")


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(text.encode("utf-8"))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site", type=Path, default=ROOT / "website")
    args = parser.parse_args()
    site = args.site.resolve()
    if not (site / "index.html").is_file():
        parser.error(f"Geen Netto-site gevonden in {site}")
    own = site_routes()
    moved = moved_routes()
    home = read(site / "index.html")
    for route, setting in own.items():
        write(site / route / "index.html", make_entry(home, route, setting))
    write(site / "admin/index.html", make_entry(read(site / "admin.html"), "admin"))
    for route in moved:
        write(site / route / "index.html", moved_page(route.count("/") + 1))
    for name in MOVED_FILES:
        write(site / name, moved_page(0))
    # De startpagina krijgt dezelfde gegenereerde kop als de andere routes.
    write(site / "index.html", seo.apply_seo(home, ""))
    missing = [route for route in seo.SITEMAP_ROUTES if route and route not in own]
    if missing:
        raise SystemExit(f"Sitemap noemt routes die niet bestaan: {', '.join(missing)}")
    write(site / "sitemap.xml", seo.sitemap())
    write(site / "robots.txt", seo.robots())
    if (site / "404.html").is_file():
        write(site / "404.html", seo.not_found_page(read(site / "404.html")))
    print(f"{len(own) + len(moved) + len(MOVED_FILES) + 1} routepagina's, sitemap.xml en robots.txt gemaakt in {site}")


if __name__ == "__main__":
    main()
