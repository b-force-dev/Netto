# -*- coding: utf-8 -*-
"""Netto — stel puzzels samen uit de goedgekeurde kandidaatvragen.

Draaien:  python tools/stel_puzzels_samen.py            (schrijft het voorstel)
          python tools/stel_puzzels_samen.py --droog    (alleen tellingen)
          python tools/stel_puzzels_samen.py --beste    (hoogste score eerst)
          python tools/stel_puzzels_samen.py --zelftest
          python tools/stel_puzzels_samen.py --rond <vraag-id> [--rond ...]
          python tools/stel_puzzels_samen.py --rond nieuws_week_2026_50.json

RONDOM ÉÉN VRAAG (nieuws in de Daily)
Met --rond zoekt het script alleen puzzels waarin die vraag zit, en toont per
vraag de beste paar (--toon, standaard 5). Een kandidaatbestand als waarde
betekent: elke goedgekeurde vraag uit dat bestand. Er wordt niets geschreven.
Zo kan een verse nieuwsvraag snel een Daily van over een paar dagen vervangen.

WAT HET DOET
Het leest alle vragen in feiten/kandidaten/ met een goedgekeurde keuring en
zoekt drietallen waarvan de antwoorden een exacte som vormen: A op B = C. C is
zelf een vraag, geen rekenuitkomst. Daaruit kiest het een set puzzels waarin
elke vraag hoogstens één keer voorkomt.

Standaard kiest het zo veel mogelijk puzzels: vragen die in weinig sommen
passen gaan eerst. Met --beste kiest het op hoogste score; dat geeft minder
puzzels, maar meer met drie sterke vragen.

WAT EEN GOEDE PUZZEL IS
Eén sterke vraag (plezier 4 of 5) is genoeg; de andere twee mogen gewoon goed
zijn. De drie vragen gaan over drie verschillende onderwerpen en hebben niet
dezelfde eenheid, anders verraadt de ene vraag de andere.

Het resultaat is een VOORSTEL. Een mens of keurder kijkt het na voordat het de
planning in gaat. Dezelfde invoer geeft altijd dezelfde uitvoer.
"""

import argparse
import glob
import json
import math
import os
import re
import sys
from collections import Counter

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

WORTEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KANDIDATEN = os.path.join(WORTEL, 'feiten', 'kandidaten')
UIT_JSON = os.path.join(WORTEL, 'puzzels', 'legendary', 'voorstel_ronde3.json')
UIT_MD = os.path.join(WORTEL, 'docs', 'audit', 'voorstel_ronde3.md')

# --- De score van een puzzel, in één oogopslag -------------------------------
STERK_VANAF = 4            # plezier 4 of 5 telt als sterke vraag
MIN_PLEZIER = 2            # een vraag met plezier 1 komt er niet in
BONUS_DRIE_CATEGORIEEN = 3
BONUS_DRIE_BESTANDEN = 2
STRAF_ALLES_ONDER_20 = 3   # 3 + 4 = 7 is geen schatpuzzel
MAX_AANDEEL_OPERATOR = 0.4 # geen bewerking boven 40% van de selectie
KERNWOORD_LENGTE = 5       # gedeeld woord van zoveel letters = zelfde onderwerp
# score = som van plezier + bonussen - straf
# -----------------------------------------------------------------------------

SPEELBANK = [
    'data/netto_frontend_puzzles.js', 'data/netto_race_pool.js',
    'data/netto_breinkrakers.js', 'data/netto_practice_puzzles.js',
    'puzzels/legendary/selectie.json', 'puzzels/legendary/selectie_ronde2.json',
]

# Woorden die in bijna elke vraag staan en dus niets over het onderwerp zeggen.
STOPWOORDEN = set('''
about after again against although among around because before being between
could does during every first from have having many much number other over
since some than that their there these they this those through total under
until were what when where which while whose will with within without would
world whole ever most more only each into also then them been official
officially originally exactly approximately there's often
'''.split())


def norm(tekst):
    return ' '.join(re.findall(r'[a-z0-9]+', str(tekst or '').lower()))


def kernwoorden(vraag, lengte=KERNWOORD_LENGTE):
    woorden = re.findall(r'[a-z]+', str(vraag.get('question_en') or '').lower())
    return {w for w in woorden if len(w) >= lengte and w not in STOPWOORDEN}


def lees_speelbank():
    """Alle teksten tussen aanhalingstekens in de speelbestanden, genormaliseerd.
    Ruim genomen: liever een kandidaat te veel overslaan dan een vraag dubbel."""
    teksten = set()
    for rel in SPEELBANK:
        pad = os.path.join(WORTEL, rel)
        if not os.path.exists(pad):
            continue
        with open(pad, encoding='utf-8') as f:
            inhoud = f.read()
        for patroon in (r'"((?:[^"\\\n]|\\.)*)"', r"'((?:[^'\\\n]|\\.)*)'"):
            for tekst in re.findall(patroon, inhoud):
                n = norm(tekst)
                if len(n) > 15:
                    teksten.add(n)
    return teksten


def lees_kandidaten(speelbank):
    vragen, tel = [], Counter()
    for pad in sorted(glob.glob(os.path.join(KANDIDATEN, '*.json'))):
        with open(pad, encoding='utf-8') as f:
            data = json.load(f)
        lijst = data if isinstance(data, list) else data.get('questions', [])
        for ruw in lijst:
            keuring = ruw.get('keuring')
            if not keuring:
                tel['zonder keuring'] += 1
                continue
            if not str(keuring.get('oordeel', '')).startswith('goedgekeurd'):
                tel['afgekeurd'] += 1
                continue
            antwoord = ruw.get('answer')
            if isinstance(antwoord, bool) or not isinstance(antwoord, int):
                tel['geen heel getal'] += 1
                continue
            if norm(ruw.get('question_en')) in speelbank or norm(ruw.get('question_nl')) in speelbank:
                tel['al in de speelbank'] += 1
                continue
            vraag = dict(ruw)
            vraag['bronbestand'] = os.path.basename(pad)
            vraag['plezier'] = int(keuring.get('plezier') or 0)
            vragen.append(vraag)
    # Hetzelfde feit in twee kandidaatbestanden: houd de leukste.
    vragen.sort(key=lambda v: (-v['plezier'], v['bronbestand'], str(v.get('id'))))
    uniek = []
    for v in vragen:
        dubbel = any(u['answer'] == v['answer'] and zelfde_onderwerp(u, v, alleen_feit=True)
                     for u in uniek)
        if dubbel:
            tel['dubbel tussen kandidaten'] += 1
        else:
            uniek.append(v)
    uniek.sort(key=lambda v: (v['bronbestand'], str(v.get('id'))))
    return uniek, tel


def zelfde_onderwerp(a, b, lengte=KERNWOORD_LENGTE, alleen_feit=False):
    if a.get('source_url') and a.get('source_url') == b.get('source_url'):
        return True
    gedeeld = kernwoorden(a, lengte) & kernwoorden(b, lengte)
    if alleen_feit:
        return len(gedeeld) >= 2
    if gedeeld:
        return True
    ea, eb = norm(a.get('unit')), norm(b.get('unit'))
    return bool(ea) and ea == eb


def beoordeel(drietal, lengte):
    """Geeft de score, of None als het drietal geen goede puzzel is."""
    plezier = [v['plezier'] for v in drietal]
    if max(plezier) < STERK_VANAF or min(plezier) < MIN_PLEZIER:
        return None
    a, b, c = drietal
    if zelfde_onderwerp(a, b, lengte) or zelfde_onderwerp(a, c, lengte) or zelfde_onderwerp(b, c, lengte):
        return None
    categorieen = {norm(v.get('category')) for v in drietal}
    if len(categorieen) < 2:
        return None
    score = sum(plezier)
    if len(categorieen) == 3:
        score += BONUS_DRIE_CATEGORIEEN
    if len({v['bronbestand'] for v in drietal}) == 3:
        score += BONUS_DRIE_BESTANDEN
    if max(v['answer'] for v in drietal) < 20:
        score -= STRAF_ALLES_ONDER_20
    return score


def zoek_sommen(vragen, lengte=KERNWOORD_LENGTE):
    """Elk drietal één keer: familie 'plus' (klein + klein = groot) of 'keer'.
    Of het een plus- of minsom wordt, kiest de selectie later."""
    op_antwoord = {}
    for v in vragen:
        op_antwoord.setdefault(v['answer'], []).append(v)
    sommen = []
    for i, a in enumerate(vragen):
        for b in vragen[i + 1:]:
            x, y = a['answer'], b['answer']
            if x == y or x <= 0 or y <= 0:
                continue
            for familie, uitkomst in (('plus', x + y), ('keer', x * y)):
                if familie == 'keer' and (x == 1 or y == 1):
                    continue
                for c in op_antwoord.get(uitkomst, []):
                    if c is a or c is b:
                        continue
                    klein, groot = (a, b) if x < y else (b, a)
                    score = beoordeel((klein, groot, c), lengte)
                    if score is None:
                        continue
                    sommen.append({'familie': familie, 'score': score,
                                   'delen': (klein, groot), 'geheel': c})
    sommen.sort(key=lambda s: (-s['score'], s['familie'], s['geheel']['answer'],
                               [str(v.get('id')) for v in s['delen']], str(s['geheel'].get('id'))))
    return sommen


OPERATOREN = {'plus': ('+', '−'), 'keer': ('×', '÷')}


def maak_puzzel(som, operator):
    klein, groot = som['delen']
    geheel = som['geheel']
    if operator in ('+', '×'):
        volgorde = [klein, groot, geheel]
    else:  # geheel − groot = klein, geheel ÷ groot = klein: de kleine blijft over
        volgorde = [geheel, groot, klein]
    a, b, c = (v['answer'] for v in volgorde)
    return {'operator': operator, 'calculation': f'{a} {operator} {b} = {c}',
            'score': som['score'], 'questions': volgorde,
            'sterk': sum(v['plezier'] >= STERK_VANAF for v in volgorde)}


def kies(sommen, maximum=60, per_vraag=1):
    grens = max(1, math.ceil(maximum * MAX_AANDEEL_OPERATOR))
    gekozen, gebruikt, per_operator = [], Counter(), Counter()

    def ronde(met_grens):
        for som in sommen:
            if len(gekozen) >= maximum:
                return
            vragen = list(som['delen']) + [som['geheel']]
            if som.get('gekozen') or any(gebruikt[id(v)] >= per_vraag for v in vragen):
                continue
            # De bewerking die nog het minst voorkomt; bij gelijkstand de eerste.
            opties = sorted(OPERATOREN[som['familie']], key=lambda o: per_operator[o])
            operator = opties[0]
            if met_grens and per_operator[operator] >= grens:
                continue
            som['gekozen'] = True
            gekozen.append(maak_puzzel(som, operator))
            per_operator[operator] += 1
            for v in vragen:
                gebruikt[id(v)] += 1

    ronde(met_grens=True)
    ronde(met_grens=False)   # liever een scheve verdeling dan te weinig puzzels
    return gekozen, per_operator


def kies_veel(sommen, maximum=60):
    """Zo veel mogelijk puzzels: neem steeds de som die de minste andere sommen
    in de weg zit (vragen die in weinig sommen passen eerst). Eén sterke vraag
    per puzzel is genoeg; de sterke vragen worden zo beter verdeeld."""
    def vragen_van(som):
        return list(som['delen']) + [som['geheel']]
    rest, gekozen, per_operator = list(sommen), [], Counter()
    while rest and len(gekozen) < maximum:
        keren = Counter(id(v) for som in rest for v in vragen_van(som))
        volgorde = {id(som): n for n, som in enumerate(rest)}   # vaste volgorde bij gelijkstand
        beste = min(rest, key=lambda som: (sum(keren[id(v)] for v in vragen_van(som)),
                                           -som['score'], volgorde[id(som)]))
        operator = sorted(OPERATOREN[beste['familie']], key=lambda o: per_operator[o])[0]
        gekozen.append(maak_puzzel(beste, operator))
        per_operator[operator] += 1
        bezet = {id(v) for v in vragen_van(beste)}
        rest = [som for som in rest if not bezet & {id(v) for v in vragen_van(som)}]
    gekozen.sort(key=lambda x: -x['score'])
    return gekozen, per_operator


def rond_vragen(vragen, sommen, doelen, toon=5):
    """Per doelvraag de beste puzzels waarin die vraag zit, als tekstregels."""
    ids = []
    for doel in doelen:
        if doel.endswith('.json'):
            ids += [str(v.get('id')) for v in vragen if v['bronbestand'] == os.path.basename(doel)]
        else:
            ids.append(doel)
    regels = []
    for doel in ids:
        vraag = next((v for v in vragen if str(v.get('id')) == doel), None)
        if not vraag:
            regels += [f'## {doel}', '  niet bruikbaar (bestaat niet, afgekeurd, geen heel getal of al gespeeld)', '']
            continue
        passend = [som for som in sommen if any(v is vraag for v in list(som['delen']) + [som['geheel']])]
        regels.append(f"## {doel} = {vraag['answer']} · {vraag.get('question_nl') or vraag.get('question_en')}")
        if not passend:
            regels += ['  geen som gevonden', '']
            continue
        for som in passend[:toon]:
            p = maak_puzzel(som, OPERATOREN[som['familie']][0])
            ander = OPERATOREN[som['familie']][1]
            regels.append(f"  {p['calculation']}  (score {p['score']}, ook als {ander})")
            for q in p['questions']:
                teken = '→' if q is vraag else ' '
                regels.append(f"    {teken} {q['answer']:>7} · {q.get('question_nl') or q.get('question_en')}"
                              f" [{q['bronbestand']}, plezier {q['plezier']}]")
        if len(passend) > toon:
            regels.append(f'  … nog {len(passend) - toon} andere sommen')
        regels.append('')
    return regels


def zelftest():
    def v(i, antwoord, plezier, categorie, tekst=None, eenheid=''):
        return {'id': f't{i}', 'answer': antwoord, 'plezier': plezier, 'category': categorie,
                'unit': eenheid, 'source_url': f'https://voorbeeld.test/{i}',
                'question_en': tekst or f'How many {dingen[i]}?', 'bronbestand': f'{i % 3}.json'}
    dingen = ['apples', 'bricks', 'candles', 'drums', 'eagles', 'forks', 'grapes', 'hammers']
    vragen = [v(0, 7, 4, 'a'), v(1, 5, 3, 'b'), v(2, 12, 4, 'c'), v(3, 35, 3, 'd'),
              v(4, 3, 1, 'e'), v(5, 4, 5, 'f'), v(6, 9, 2, 'g'), v(7, 13, 3, 'h')]
    sommen = zoek_sommen(vragen)
    for s in sommen:
        x, y = (d['answer'] for d in s['delen'])
        assert (x + y if s['familie'] == 'plus' else x * y) == s['geheel']['answer'], 'som niet exact'
        alle = list(s['delen']) + [s['geheel']]
        assert max(q['plezier'] for q in alle) >= STERK_VANAF, 'geen sterke vraag'
        assert all(q['id'] != 't4' for q in alle), 'vraag met plezier 1 gebruikt'
    assert any(s['familie'] == 'plus' and s['geheel']['answer'] == 12 for s in sommen), '7 + 5 = 12 gemist'
    assert any(s['familie'] == 'keer' and s['geheel']['answer'] == 35 for s in sommen), '7 × 5 = 35 gemist'
    for gekozen in (kies_veel(sommen, maximum=10)[0], kies(sommen, maximum=10)[0]):
        assert gekozen, 'geen puzzel gekozen'
        ids = [q['id'] for p in gekozen for q in p['questions']]
        assert len(ids) == len(set(ids)), 'vraag dubbel gebruikt'
        for p in gekozen:
            a, b, c = (q['answer'] for q in p['questions'])
            uitkomst = {'+': a + b, '−': a - b, '×': a * b, '÷': a // b}[p['operator']]
            assert uitkomst == c and p['calculation'] == f"{a} {p['operator']} {b} = {c}", 'vorm klopt niet'
    # Zelfde eenheid of gedeeld kernwoord: geen puzzel.
    zelfde = [v(0, 7, 5, 'a', 'How tall is the tower?', 'm'), v(1, 5, 5, 'b', 'How deep is the lake?', 'm'),
              v(2, 12, 5, 'c', 'How many apples?')]
    assert not zoek_sommen(zelfde), 'zelfde eenheid niet geweigerd'
    woord = [v(0, 7, 5, 'a', 'How many castles in Wales?'), v(1, 5, 5, 'b', 'How many castles in Spain?'),
             v(2, 12, 5, 'c', 'How many apples?')]
    assert not zoek_sommen(woord), 'gedeeld kernwoord niet geweigerd'
    # Rondom één vraag: alleen sommen met die vraag erin.
    sommen = zoek_sommen(vragen)
    regels = rond_vragen(vragen, sommen, ['t3'])
    assert any('7 × 5 = 35' in r or '5 × 7 = 35' in r for r in regels), 'som rond t3 gemist'
    assert not any('= 12' in r for r in regels), 'som zonder t3 getoond'
    print('Zelftest geslaagd.')


def main():
    p = argparse.ArgumentParser(description='Stel puzzels samen uit goedgekeurde kandidaatvragen.')
    p.add_argument('--max', type=int, default=120, help='hoogste aantal puzzels (standaard 120)')
    p.add_argument('--beste', action='store_true',
                   help='kies op hoogste score (minder puzzels, meer met drie sterke vragen)')
    p.add_argument('--per-vraag', type=int, default=1,
                   help='hoe vaak een vraag gebruikt mag worden (alleen met --beste)')
    p.add_argument('--kernwoord', type=int, default=KERNWOORD_LENGTE,
                   help='lengte van een gedeeld woord dat als zelfde onderwerp telt')
    p.add_argument('--droog', action='store_true', help='alleen tellingen, niets schrijven')
    p.add_argument('--rond', action='append', metavar='ID_OF_BESTAND',
                   help='alleen puzzels met deze vraag (of elke vraag uit dit kandidaatbestand)')
    p.add_argument('--toon', type=int, default=5, help='aantal puzzels per vraag bij --rond')
    p.add_argument('--zelftest', action='store_true')
    args = p.parse_args()
    if args.zelftest:
        return zelftest()

    vragen, tel = lees_kandidaten(lees_speelbank())
    sommen = zoek_sommen(vragen, args.kernwoord)
    if args.rond:
        print('\n'.join(rond_vragen(vragen, sommen, args.rond, args.toon)))
        return
    if args.beste:
        gekozen, per_operator = kies(sommen, args.max, args.per_vraag)
    else:
        gekozen, per_operator = kies_veel(sommen, args.max)
    sterk = sum(v['plezier'] >= STERK_VANAF for v in vragen)
    regels = [
        f'Bruikbare vragen: {len(vragen)} (waarvan sterk: {sterk})',
        'Overgeslagen: ' + (', '.join(f'{k} {n}' for k, n in sorted(tel.items())) or 'niets'),
        f'Gevonden sommen: {len(sommen)}',
        f'Gekozen puzzels: {len(gekozen)}',
        'Per bewerking: ' + ', '.join(f'{o} {per_operator[o]}' for o in ('+', '−', '×', '÷')),
        f'Met 2 of 3 sterke vragen: {sum(x["sterk"] >= 2 for x in gekozen)}'
        f' (waarvan 3 sterk: {sum(x["sterk"] == 3 for x in gekozen)})',
    ]
    print('\n'.join(regels))
    if args.droog:
        return

    uit = [{'number': n, 'operator': x['operator'], 'calculation': x['calculation'],
            'score': x['score'], 'questions': x['questions']} for n, x in enumerate(gekozen, 1)]
    with open(UIT_JSON, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(uit, f, ensure_ascii=False, indent=2)
        f.write('\n')
    md = ['# Voorstel legendary ronde 3', '',
          'Gemaakt door `tools/stel_puzzels_samen.py` uit de goedgekeurde kandidaatvragen.',
          'Dit is een voorstel: nog nakijken voordat het de planning in gaat.', '']
    md += [f'- {r}' for r in regels]
    md += ['', '| # | Som | Vraag A | Vraag B | Vraag C | Categorieën |', '|---:|---|---|---|---|---|']
    for n, x in enumerate(gekozen, 1):
        cellen = [f"{str(q.get('question_nl') or q.get('question_en')).replace('|', '/')} ({q['plezier']})"
                  for q in x['questions']]
        cats = ', '.join(str(q.get('category') or '') for q in x['questions'])
        md.append(f"| {n} | {x['calculation']} | {cellen[0]} | {cellen[1]} | {cellen[2]} | {cats} |")
    md += ['', 'Het getal tussen haakjes is het plezier uit de keuring (1–5).', '']
    with open(UIT_MD, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(md))
    print(f'Geschreven: {os.path.relpath(UIT_JSON, WORTEL)} en {os.path.relpath(UIT_MD, WORTEL)}')


if __name__ == '__main__':
    main()
