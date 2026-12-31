#!/usr/bin/env python3
"""Zoekmachine- en deelgegevens van Netto: titels, beschrijvingen, JSON-LD, sitemap en robots.txt.

Dit bestand is de enige plek waar de teksten voor Google en deelvoorbeelden
staan. `bouw_routes.py` gebruikt het bij het publiceren; met `--bron-bijwerken`
schrijft het ook de kop van index.html in de project-root, zodat de startpagina
ook lokaal al goed is.

Volledig adres wijzigen (bijvoorbeeld bij een eigen domein): pas alleen SITE_URL
hieronder aan, draai `python tools/seo.py --bron-bijwerken` en
`python tools/sync_website.py`. Zie docs/vindbaarheid.md voor de overige stappen.
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
import re
import sys
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# ---------------------------------------------------------------------------
# Het enige adres van de site. Een andere host kan bij het bouwen zijn eigen adres meegeven met NETTO_URL.
SITE_URL = os.environ.get("NETTO_URL", "https://b-force-dev.github.io/Netto/").rstrip("/") + "/"
# ---------------------------------------------------------------------------

SERVER_URL = "https://bqatnnouxkjdzvvhqbly.supabase.co"  # het enige andere adres waar de site mee praat
SITE_NAME = "Netto"
SOCIAL_IMAGE = "og-image.jpg"          # 1200 x 630
SOCIAL_IMAGE_ALT_EN = "Netto: guess three numbers that make one sum. A new one every day."
SOCIAL_IMAGE_ALT_NL = "Netto: schat drie getallen die samen één som vormen. Elke dag een nieuwe."

HEAD_BEGIN = "<!-- seo:begin (gegenereerd door tools/seo.py, niet met de hand wijzigen) -->"
HEAD_END = "<!-- seo:end -->"
NOSCRIPT_BEGIN = "<!-- seo:noscript-begin -->"
NOSCRIPT_END = "<!-- seo:noscript-end -->"
HEAD_RE = re.compile(re.escape("<!-- seo:begin") + r".*?" + re.escape(HEAD_END), re.S)
NOSCRIPT_RE = re.compile(re.escape(NOSCRIPT_BEGIN) + r".*?" + re.escape(NOSCRIPT_END), re.S)

# Routes die in de sitemap komen: de blijvende pagina's, geen losse puzzels of datums.
# Volgorde = volgorde in de sitemap. Elke route staat ook in PAGES hieronder.
SITEMAP_ROUTES = (
    "", "daily", "how-to-play", "daily-archive", "about", "privacy",
)

# Zoekwoorden staan in gewone zinnen, niet als lijstje: ze zijn bedoeld voor mensen.
PAGES: dict[str, dict] = {
    "": {
        "title": ("Netto – guess three numbers that make one sum",
                  "Netto – schat drie getallen die samen één som vormen"),
        "description": (
            "A free daily guessing game. Three surprising questions, three numbers, and your answers have to make the sum work. One new puzzle every day.",
            "Een gratis dagelijks schatspel. Drie verrassende vragen, drie getallen, en jouw antwoorden moeten samen de som kloppend maken. Elke dag een nieuwe.",
        ),
        "h1": "Netto: a daily estimation game",
        "body": [
            "Every day Netto asks three questions that each have a number as the answer. Together the three answers make one sum, such as 8 × 11 = 88. Guess all three, make your sum fit and see how close you were.",
            "There is one new puzzle every day. Missed one? You can still play earlier days from the calendar.",
        ],
    },
    "daily": {
        "title": ("Today's Netto – guess three numbers that make one sum",
                  "De Netto van vandaag – schat drie getallen die samen één som vormen"),
        "description": (
            "Today's Netto: three surprising questions and one sum that has to fit. One try. How close can you get?",
            "De Netto van vandaag: drie verrassende vragen en één som die moet kloppen. Eén kans. Hoe dichtbij kom jij?",
        ),
        "h1": "Today's Daily",
        "body": ["Three questions, one sum, one try. A new Daily appears at midnight."],
    },
    "how-to-play": {
        "title": ("How to play Netto – rules of the daily estimation game",
                  "Zo speel je Netto – de regels van het dagelijkse schatspel"),
        "description": (
            "Learn how Netto works: estimate three answers, make the sum fit and get as close as you can. Rules and scoring explained.",
            "Zo werkt Netto: schat drie antwoorden, maak de som kloppend en kom zo dichtbij mogelijk. Spelregels en puntentelling uitgelegd.",
        ),
        "h1": "How to play Netto",
        "body": [
            "Estimate three answers, make the sum fit and get as close as you can.",
            "1. Estimate all three answers. Enter your best estimate for each question. You do not need to know the exact answer.",
            "2. Make the sum fit. The first two answers combine to make the third, for example 8 × 11 = 88. Use an answer you trust to check the other two.",
            "3. Submit once. An exact answer is worth 100. If you are twice too high or too low, it is worth 50. Your score is the average of all three.",
        ],
        "faq": [
            ("How do you play Netto?",
             "Every puzzle has three questions. Enter your best estimate for each one; you do not need to know the exact answer."),
            ("How do the three answers belong together?",
             "The first two answers combine to make the third, for example 8 × 11 = 88. Use an answer you trust to check the other two."),
            ("How is the score calculated?",
             "For each question the smaller number is divided by the larger one. An exact answer is worth 100, and an answer that is twice too high or too low is worth 50. Your score is the average of the three."),
        ],
    },
    "daily-archive": {
        "title": ("Daily Archive – play past Netto puzzles",
                  "Daily-archief – speel eerdere Netto-puzzels"),
        "description": (
            "Missed a day? Play earlier Netto Daily puzzles from the calendar.",
            "Een dag gemist? Speel eerdere Netto Dailies via de kalender.",
        ),
        "h1": "Daily Archive",
        "body": ["Play the Dailies you missed."],
    },
    "leaderboard": {
        "title": ("Leaderboard – see how you rank | Netto",
                  "Ranglijst – zie hoe jij scoort | Netto"),
        "description": (
            "Today's best scores and the longest streaks in Netto. Create an account and join.",
            "De beste scores van vandaag en de langste reeksen in Netto. Maak een account en doe mee.",
        ),
        "h1": "Leaderboard",
        "body": ["Today's best scores and the longest streaks."],
    },
    "about": {
        "title": ("About Netto – a game about estimating well",
                  "Over Netto – een spel over goed schatten"),
        "description": (
            "Netto is a game about estimating well, made by B-Force. You do not need to know every fact: logic, a feel for proportions and a good guess are enough.",
            "Netto is een spel over goed schatten, gemaakt door B-Force. Je hoeft niet ieder feit te kennen: logica, gevoel voor verhoudingen en een goede gok zijn genoeg.",
        ),
        "h1": "A game about estimating well",
        "body": [
            "You do not need to know every fact. Netto rewards logic, a feel for proportions and a well-judged guess.",
            "B-Force writes and checks the questions. Every answer comes with its source.",
        ],
    },
    "privacy": {
        "title": ("Privacy | Netto", "Privacy | Netto"),
        "description": (
            "What Netto saves when you play, what an account adds, and how to remove it. No ads, no cookies.",
            "Wat Netto bewaart als je speelt, wat er bij een account bijkomt en hoe je het weghaalt. Geen advertenties, geen cookies.",
        ),
        "h1": "Privacy",
        "body": ["What Netto saves when you play, what an account adds, and how to remove it."],
    },
}

# Pagina's die bestaan maar geen zoekresultaat horen te zijn.
# Zelfde vorm als PAGES; ontbrekende velden vallen terug op de startpagina.
UTILITY_PAGES: dict[str, dict] = {
    "settings": {"title": ("Settings | Netto", "Instellingen | Netto"), "h1": "Settings"},
    "submit-question": {"title": ("Submit a question | Netto", "Stuur een vraag in | Netto"), "h1": "Submit a question"},
    "practice": {
        "title": ("Practice puzzle – learn to play Netto", "Oefenpuzzel – leer Netto spelen"),
        "description": (
            "Two questions you probably know, one you probably don't. Let the sum do the rest.",
            "Twee vragen die je vast weet, en één die je vast niet weet. De som doet de rest.",
        ),
        "h1": "Practice puzzle",
    },
    "account": {"title": ("Account | Netto", "Account | Netto"), "h1": "Account"},
    "stats": {"title": ("Statistics | Netto", "Statistieken | Netto"), "h1": "Statistics"},
    "admin": {"title": ("Admin | Netto", "Beheer | Netto"), "h1": "Admin"},
}


def page_url(route: str) -> str:
    """Volledig adres van een route; de startpagina is SITE_URL zelf."""
    return f"{SITE_URL}{route}/" if route else SITE_URL


def meta_for(route: str) -> dict:
    """Alle gegevens van één route: tekst, of hij geïndexeerd mag worden en welke JSON-LD erbij hoort."""
    home = PAGES[""]
    if route in PAGES:
        page = dict(PAGES[route])
        page["index"] = True
        return page
    if route in UTILITY_PAGES:
        page = {**home, **UTILITY_PAGES[route]}
        page["body"] = []
        page["index"] = False
        return page
    # Losse puzzels en datums: bruikbaar om te delen, maar dunne herhaling voor een zoekmachine.
    kind, _, key = route.partition("/")
    parent = {"daily": "daily"}.get(kind)
    if not parent:
        raise KeyError(f"Geen zoekgegevens voor route '{route}'")
    labels = {
        "daily": (f"Netto Daily {key}", f"Netto Daily {key}"),
    }[kind]
    page = dict(PAGES[parent])
    page["title"] = labels
    page["h1"] = labels[0].replace(" | Netto", "")
    page["body"] = PAGES[parent]["body"][:1]
    page.pop("faq", None)
    page["index"] = False
    return page


CSP_RE = re.compile(r'(<meta http-equiv="Content-Security-Policy" content=")[^"]*(">)')
INLINE_SCRIPT_RE = re.compile(r'<script(?P<attrs>(?![^>]*\bsrc=)[^>]*)>(?P<code>.*?)</script>', re.S)


def apply_csp(source: str) -> str:
    """Alleen eigen scripts, plus de paar regels die in de pagina zelf staan (herkend aan hun controlegetal)."""
    hashes = []
    for match in INLINE_SCRIPT_RE.finditer(source):
        if "application/ld+json" not in match["attrs"]:
            code = match["code"].replace("\r\n", "\n").encode("utf-8")  # zo leest een browser het ook
            hashes.append(f"'sha256-{base64.b64encode(hashlib.sha256(code).digest()).decode()}'")
    policy = "; ".join((
        "default-src 'self'", "script-src 'self' " + " ".join(hashes), "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:", f"connect-src 'self' {SERVER_URL}", "object-src 'none'",
        "base-uri 'self'", "form-action 'self'",
    ))
    return CSP_RE.sub(lambda m: m[1] + policy + m[2], source, count=1)


def _attr(value: str) -> str:
    return escape(value, quote=True)


def _data_nl(nl: str, en: str) -> str:
    return f' data-nl="{_attr(nl)}"' if nl != en else ""


def json_ld(route: str, page: dict) -> list[dict]:
    """Gestructureerde gegevens: WebSite en VideoGame op de startpagina, FAQ bij de spelregels."""
    graph: list[dict] = []
    image = SITE_URL + SOCIAL_IMAGE
    if route == "":
        graph.append({
            "@type": "WebSite",
            "@id": SITE_URL + "#website",
            "url": SITE_URL,
            "name": SITE_NAME,
            "description": page["description"][0],
            "inLanguage": "en",
        })
        graph.append({
            "@type": "VideoGame",
            "@id": SITE_URL + "#game",
            "url": SITE_URL,
            "name": SITE_NAME,
            "description": page["description"][0],
            "image": image,
            "genre": ["Puzzle", "Trivia", "Estimation"],
            "applicationCategory": "GameApplication",
            "gamePlatform": "Web browser",
            "operatingSystem": "Any",
            "playMode": "SinglePlayer",
            "inLanguage": "en",
            "isAccessibleForFree": True,
            "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR"},
            "publisher": {"@type": "Organization", "name": "B-Force"},
            "isPartOf": {"@id": SITE_URL + "#website"},
        })
    elif page["index"]:
        graph.append({
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": SITE_NAME, "item": SITE_URL},
                {"@type": "ListItem", "position": 2, "name": page["h1"], "item": page_url(route)},
            ],
        })
    if page.get("faq"):
        graph.append({
            "@type": "FAQPage",
            "mainEntity": [
                {"@type": "Question", "name": question,
                 "acceptedAnswer": {"@type": "Answer", "text": answer}}
                for question, answer in page["faq"]
            ],
        })
    return graph


def head_block(route: str) -> str:
    page = meta_for(route)
    (title_en, title_nl), (desc_en, desc_nl) = page["title"], page.get("description", PAGES[""]["description"])
    url = page_url(route)
    image = SITE_URL + SOCIAL_IMAGE
    lines = [
        HEAD_BEGIN,
        f'<title{_data_nl(title_nl, title_en)}>{escape(title_en)}</title>',
        f'<meta name="description" content="{_attr(desc_en)}"{_data_nl(desc_nl, desc_en)}>',
    ]
    if page["index"]:
        lines.append(f'<link rel="canonical" href="{_attr(url)}">')
    else:
        lines.append('<meta name="robots" content="noindex, follow">')
    lines += [
        '<meta property="og:type" content="website">',
        f'<meta property="og:site_name" content="{SITE_NAME}">',
        '<meta property="og:locale" content="en_US">',
        f'<meta property="og:title" content="{_attr(title_en)}"{_data_nl(title_nl, title_en)}>',
        f'<meta property="og:description" content="{_attr(desc_en)}"{_data_nl(desc_nl, desc_en)}>',
        f'<meta property="og:url" content="{_attr(url)}">',
        f'<meta property="og:image" content="{_attr(image)}">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        f'<meta property="og:image:alt" content="{_attr(SOCIAL_IMAGE_ALT_EN)}"{_data_nl(SOCIAL_IMAGE_ALT_NL, SOCIAL_IMAGE_ALT_EN)}>',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{_attr(title_en)}"{_data_nl(title_nl, title_en)}>',
        f'<meta name="twitter:description" content="{_attr(desc_en)}"{_data_nl(desc_nl, desc_en)}>',
        f'<meta name="twitter:image" content="{_attr(image)}">',
    ]
    graph = json_ld(route, page)
    if graph:
        payload = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, indent=2)
        payload = payload.replace("<", "\\u003c")
        lines.append(f'<script type="application/ld+json">\n{payload}\n</script>')
    lines.append(HEAD_END)
    return "\n".join(lines)


NAV_LINKS = (
    ("daily", "Today's Daily"), ("how-to-play", "How to play"), ("daily-archive", "Earlier Dailies"),
    ("about", "About Netto"),
)


def noscript_block(route: str) -> str:
    """Tekst voor wie (of wat) geen JavaScript draait: een kale pagina met uitleg en echte links."""
    page = meta_for(route)
    paragraphs = "".join(f"<p>{escape(text)}</p>" for text in page["body"])
    links = " · ".join(f'<a href="{path}/" style="color:#ffd84a">{escape(label)}</a>' for path, label in NAV_LINKS)
    return (
        f"{NOSCRIPT_BEGIN}\n"
        '<noscript><div style="position:relative;z-index:5;max-width:40rem;margin:0 auto;padding:5rem 1.25rem 2rem;'
        'color:#fff;font:16px/1.55 system-ui,sans-serif">'
        f"<h1>{escape(page['h1'])}</h1>{paragraphs}"
        "<p>Netto needs JavaScript to run. Please turn it on in your browser to play.</p>"
        f'<p>{links}</p></div></noscript>\n'
        f"{NOSCRIPT_END}"
    )


def apply_seo(source: str, route: str) -> str:
    """Zet de kop- en noscript-blokken van `route` in een HTML-bron met de markeringen."""
    if not HEAD_RE.search(source) or not NOSCRIPT_RE.search(source):
        raise ValueError("De HTML-bron mist de seo:begin/seo:end-markeringen")
    eol = "\r\n" if "\r\n" in source else "\n"
    # Een lambda voorkomt dat backslashes in de JSON als regex-verwijzing worden gelezen.
    source = HEAD_RE.sub(lambda _: head_block(route).replace("\n", eol), source, count=1)
    source = NOSCRIPT_RE.sub(lambda _: noscript_block(route).replace("\n", eol), source, count=1)
    return apply_csp(source)


def sitemap() -> str:
    urls = "\n".join(f"  <url><loc>{escape(page_url(route))}</loc></url>" for route in SITEMAP_ROUTES)
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{urls}\n</urlset>\n"
    )


def robots() -> str:
    return f"User-agent: *\nAllow: /\n\nSitemap: {SITE_URL}sitemap.xml\n"


def not_found_page(source: str) -> str:
    """404.html gebruikt een absolute basis, want hij wordt op elke diepte getoond."""
    return re.sub(r'<base href="[^"]*">', lambda _: f'<base href="{SITE_URL}">', source, count=1)


# Bestanden in de project-root waarvan het seo-gedeelte met `--bron-bijwerken` wordt beheerd.
SOURCE_FILES = {
    "index.html": lambda source: apply_seo(source, ""),
    "404.html": not_found_page,
}


def update_sources(check: bool) -> int:
    stale = []
    for name, convert in SOURCE_FILES.items():
        path = ROOT / name
        if not path.is_file():
            continue
        # Bytes lezen en schrijven, zodat de regeleindes van het bestand (CRLF of LF) blijven staan.
        current = path.read_bytes().decode("utf-8")
        expected = convert(current)
        if expected != current:
            stale.append(name)
            if not check:
                path.write_bytes(expected.encode("utf-8"))
    if stale:
        print(("Verouderd: " if check else "Bijgewerkt: ") + ", ".join(stale))
        return 1 if check else 0
    print("Het seo-gedeelte van de bronbestanden is actueel.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--bron-bijwerken", action="store_true", help="schrijf het seo-gedeelte van index.html en 404.html in de root")
    group.add_argument("--bron-controleren", action="store_true", help="faal als dat gedeelte niet actueel is")
    args = parser.parse_args()
    return update_sources(check=args.bron_controleren)


if __name__ == "__main__":
    sys.exit(main())
