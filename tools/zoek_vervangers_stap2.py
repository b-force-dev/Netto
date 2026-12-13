# -*- coding: utf-8 -*-
"""Netto — stap 2: zoek vervangende vragen voor foute vragen zonder de som te breken.

Draaien:  python tools/zoek_vervangers_stap2.py            (schrijft JSON en MD)
          python tools/zoek_vervangers_stap2.py --droog    (alleen tellingen)
          python tools/zoek_vervangers_stap2.py --zelftest (ingebouwde test)

Dit script wijzigt GEEN speldata. Het schrijft alleen een voorstel naar:
- docs/audit/stap2_vervangers.json
- docs/audit/stap2_vervangers.md
"""

import argparse
import json
import os
import sys
from collections import Counter

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

MAP_TOOLS = os.path.dirname(os.path.abspath(__file__))
if MAP_TOOLS not in sys.path:
    sys.path.insert(0, MAP_TOOLS)

from stel_puzzels_samen import lees_kandidaten, lees_speelbank  # noqa: E402

WORTEL = os.path.dirname(MAP_TOOLS)
IN_CORRECTIES = os.path.join(WORTEL, 'docs', 'audit', 'hulpwoorden_correcties.json')
IN_RONDE3 = os.path.join(WORTEL, 'puzzels', 'legendary', 'voorstel_ronde3.json')
UIT_JSON = os.path.join(WORTEL, 'docs', 'audit', 'stap2_vervangers.json')
UIT_MD = os.path.join(WORTEL, 'docs', 'audit', 'stap2_vervangers.md')

STATUSSEN = {'antwoord_wijzigt', 'schrappen', 'onbevestigd'}


def is_heel_getal(waarde):
    return isinstance(waarde, int) and not isinstance(waarde, bool)


def max_gebruik_voor_modus(modus):
    """Race en overige modi: 1 keer per kandidaat; breinkrakers: hooguit 4 keer."""
    if 'breinkrakers' in str(modus or '').lower():
        return 4
    return 1


def kandidaat_sleutel(kandidaat):
    return (str(kandidaat.get('bronbestand') or ''), str(kandidaat.get('id') or ''))


def lees_json(pad):
    with open(pad, encoding='utf-8') as f:
        return json.load(f)


def verzamel_ronde3_bezetting(ronde3_puzzels):
    """Verzamel sleutels en losse id's van kandidaten die al in ronde 3 zitten."""
    sleutels, losse_ids = set(), set()
    for puzzel in ronde3_puzzels:
        for vraag in puzzel.get('questions', []):
            qid = vraag.get('id')
            if qid is None:
                continue
            bron = vraag.get('bronbestand')
            if bron:
                sleutels.add((str(bron), str(qid)))
            else:
                losse_ids.add(str(qid))
    return sleutels, losse_ids


def is_bezet_in_ronde3(kandidaat, ronde3_sleutels, ronde3_ids):
    return (kandidaat_sleutel(kandidaat) in ronde3_sleutels
            or str(kandidaat.get('id') or '') in ronde3_ids)


def maak_kandidaat_weergave(kandidaat, bezet):
    return {
        'id': kandidaat.get('id'),
        'bronbestand': kandidaat.get('bronbestand', ''),
        'question_en': kandidaat.get('question_en'),
        'question_nl': kandidaat.get('question_nl'),
        'answer': kandidaat.get('answer'),
        'unit': kandidaat.get('unit'),
        'plezier': int(kandidaat.get('plezier') or 0),
        'bezet_in_ronde3': bool(bezet),
    }


def verzamel_vindplaatsen(correcties):
    plekken = []
    for item in correcties:
        if item.get('status') not in STATUSSEN:
            continue
        for vp in item.get('vindplaatsen', []):
            plekken.append({
                'ids': list(item.get('ids', [])),
                'oud_en': item.get('oud_en'),
                'oud_nl': item.get('oud_nl'),
                'oud_antwoord': item.get('oud_antwoord'),
                'nieuw_antwoord': item.get('nieuw_antwoord'),
                'status': item.get('status'),
                'bestand': vp.get('bestand'),
                'modus': vp.get('modus'),
                'puzzel_id': vp.get('puzzel_id'),
                'vraag': vp.get('vraag'),
                'som_oud': vp.get('som_oud'),
            })
    return plekken


def zoek_en_wijs_toe(plekken, kandidaten, ronde3_puzzels):
    """Koppel elke vindplaats aan exact passende kandidaten en wijs met minste keuze eerst toe."""
    ronde3_sleutels, ronde3_ids = verzamel_ronde3_bezetting(ronde3_puzzels)

    op_antwoord = {}
    for k in kandidaten:
        ant = k.get('answer')
        if not is_heel_getal(ant):
            continue
        bezet = is_bezet_in_ronde3(k, ronde3_sleutels, ronde3_ids)
        op_antwoord.setdefault(ant, []).append(maak_kandidaat_weergave(k, bezet))

    for lijst in op_antwoord.values():
        lijst.sort(key=lambda c: (c['bezet_in_ronde3'], -c['plezier'], c['bronbestand'], str(c['id'])))

    opties_per_plek = []
    for plek in plekken:
        ant = plek.get('oud_antwoord')
        opties = list(op_antwoord.get(ant, [])) if is_heel_getal(ant) else []
        opties_per_plek.append(opties)

    gebruik = Counter()
    in_puzzel = {}
    gekozen = [None] * len(plekken)

    def beschikbare_opties(idx):
        modus = plekken[idx].get('modus')
        grens = max_gebruik_voor_modus(modus)
        puzzel_sleutel = (modus, plekken[idx].get('puzzel_id'))
        al_in_puzzel = in_puzzel.get(puzzel_sleutel, set())
        resultaat = []
        for opt in opties_per_plek[idx]:
            ks = kandidaat_sleutel(opt)
            if gebruik[(modus, ks)] < grens and ks not in al_in_puzzel:
                resultaat.append(opt)
        return resultaat

    open_plekken = [i for i, opt in enumerate(opties_per_plek) if opt]
    while open_plekken:
        # Kies steeds de vindplaats met de minste resterende keuzes (bij gelijkstand: totaal opties, daarna volgorde).
        beste_idx = min(
            open_plekken,
            key=lambda i: (len(beschikbare_opties(i)), len(opties_per_plek[i]), i),
        )
        open_plekken.remove(beste_idx)
        beschikbaar = beschikbare_opties(beste_idx)
        if not beschikbaar:
            continue
        kand = beschikbaar[0]
        gekozen[beste_idx] = kand
        modus = plekken[beste_idx].get('modus')
        ks = kandidaat_sleutel(kand)
        gebruik[(modus, ks)] += 1
        puzzel_sleutel = (modus, plekken[beste_idx].get('puzzel_id'))
        in_puzzel.setdefault(puzzel_sleutel, set()).add(ks)

    resultaten = []
    for plek, opties, vervanger in zip(plekken, opties_per_plek, gekozen):
        if vervanger is None:
            andere = list(opties)
        else:
            vk = kandidaat_sleutel(vervanger)
            andere = [o for o in opties if kandidaat_sleutel(o) != vk]
        rij = dict(plek)
        rij['vervanger'] = vervanger
        rij['andere_opties'] = andere
        resultaten.append(rij)
    return resultaten


def bereken_tellingen(resultaten):
    totaal = len(resultaten)
    met = sum(1 for r in resultaten if r['vervanger'] is not None)
    zonder = totaal - met
    per_modus = {}
    for r in resultaten:
        m = str(r.get('modus') or 'onbekend')
        stat = per_modus.setdefault(m, {'totaal': 0, 'met': 0, 'zonder': 0})
        stat['totaal'] += 1
        if r['vervanger'] is not None:
            stat['met'] += 1
        else:
            stat['zonder'] += 1
    return {'totaal': totaal, 'met': met, 'zonder': zonder, 'per_modus': per_modus}


def schoon_cel(tekst):
    return str(tekst if tekst is not None else '').replace('|', '/').replace('\n', ' ')


def maak_markdown(resultaten, tellingen):
    regels = [
        '# Stap 2: vervangende vragen zoeken',
        '',
        'Voorstel gemaakt door `tools/zoek_vervangers_stap2.py` (geen spelbestanden aangepast).',
        '',
        '## Tellingen',
        '',
        f"- Aantal plekken (`antwoord_wijzigt`, `schrappen`, `onbevestigd`): {tellingen['totaal']}",
        f"- Met vervanger: {tellingen['met']}",
        f"- Zonder vervanger: {tellingen['zonder']}",
        '',
        '| Modus | Plekken | Met vervanger | Zonder vervanger |',
        '|---|---:|---:|---:|',
    ]
    for modus, stat in sorted(tellingen['per_modus'].items()):
        regels.append(f"| {schoon_cel(modus)} | {stat['totaal']} | {stat['met']} | {stat['zonder']} |")

    met_lijst = [r for r in resultaten if r['vervanger'] is not None]
    regels += [
        '',
        '## Vervangers',
        '',
    ]
    if met_lijst:
        regels += [
            '| Modus | Puzzel | Plek | Oude vraag (ids) | Antwoord | Gekozen vervanger (NL) | Plezier | Ronde 3 | Andere opties |',
            '|---|---|---|---|---:|---|---:|---|---:|',
        ]
        for r in met_lijst:
            v = r['vervanger']
            ids_str = ', '.join(str(x) for x in r['ids'])
            oud_tekst = f"{schoon_cel(r['oud_nl'])} ({schoon_cel(ids_str)})"
            nieuw_tekst = f"{schoon_cel(v['question_nl'] or v['question_en'])} (`{schoon_cel(v['id'])}`)"
            ronde3_str = 'ja' if v['bezet_in_ronde3'] else 'nee'
            regels.append(
                f"| {schoon_cel(r['modus'])} | `{schoon_cel(r['puzzel_id'])}` | `{schoon_cel(r['vraag'])}` "
                f"| {oud_tekst} | {r['oud_antwoord']} | {nieuw_tekst} | {v['plezier']} "
                f"| {ronde3_str} | {len(r['andere_opties'])} |"
            )
    else:
        regels.append('Geen vervangers gevonden.')

    zonder_lijst = [r for r in resultaten if r['vervanger'] is None]
    regels += [
        '',
        '## Geen vervanger: de som moet opnieuw gemaakt worden',
        '',
    ]
    if zonder_lijst:
        for r in zonder_lijst:
            ids_str = ', '.join(str(x) for x in r['ids'])
            extra = ''
            if r['andere_opties']:
                extra = f" — had {len(r['andere_opties'])} optie(s), maar limiet in `{r['modus']}` bereikt"
            regels.append(
                f"- **{r['modus']}** `{r['puzzel_id']}` (`{r['vraag']}`, som `{r['som_oud']}`): "
                f"[{ids_str}] {r['oud_nl']} (oud antwoord `{r['oud_antwoord']}`, status `{r['status']}`){extra}"
            )
    else:
        regels.append('Alle plekken hebben een vervanger gekregen.')

    regels.append('')
    return '\n'.join(regels)


def zelftest():
    correcties = [
        {
            'ids': ['v1'], 'oud_nl': 'Oud 1', 'oud_en': 'Old 1',
            'oud_antwoord': 10, 'nieuw_antwoord': 11, 'status': 'antwoord_wijzigt',
            'vindplaatsen': [
                {'bestand': 'race.js', 'modus': 'race', 'puzzel_id': 'p1', 'vraag': 'q1', 'som_oud': '10 + 2 = 12'},
                {'bestand': 'bk.js', 'modus': 'breinkrakers', 'puzzel_id': 'b1', 'vraag': 'q1', 'som_oud': '10 + 1 = 11'},
                {'bestand': 'bk.js', 'modus': 'breinkrakers', 'puzzel_id': 'b2', 'vraag': 'q1', 'som_oud': '10 + 2 = 12'},
                {'bestand': 'bk.js', 'modus': 'breinkrakers', 'puzzel_id': 'b3', 'vraag': 'q1', 'som_oud': '10 + 3 = 13'},
                {'bestand': 'bk.js', 'modus': 'breinkrakers', 'puzzel_id': 'b4', 'vraag': 'q1', 'som_oud': '10 + 4 = 14'},
                {'bestand': 'bk.js', 'modus': 'breinkrakers', 'puzzel_id': 'b5', 'vraag': 'q1', 'som_oud': '10 + 5 = 15'},
            ],
        },
        {
            'ids': ['v2'], 'oud_nl': 'Oud 2', 'oud_en': 'Old 2',
            'oud_antwoord': 20, 'nieuw_antwoord': 21, 'status': 'schrappen',
            'vindplaatsen': [
                {'bestand': 'race.js', 'modus': 'race', 'puzzel_id': 'p2', 'vraag': 'q1', 'som_oud': '20 + 1 = 21'},
            ],
        },
        {
            'ids': ['v3'], 'oud_nl': 'Oud 3', 'oud_en': 'Old 3',
            'oud_antwoord': 20, 'nieuw_antwoord': 22, 'status': 'onbevestigd',
            'vindplaatsen': [
                {'bestand': 'race.js', 'modus': 'race', 'puzzel_id': 'p3', 'vraag': 'q2', 'som_oud': '20 + 2 = 22'},
            ],
        },
        {
            'ids': ['v_tekst'], 'oud_nl': 'Tekst', 'oud_en': 'Text',
            'oud_antwoord': 10, 'nieuw_antwoord': 10, 'status': 'tekst',
            'vindplaatsen': [
                {'bestand': 'race.js', 'modus': 'race', 'puzzel_id': 'p4', 'vraag': 'q1', 'som_oud': '10 + 1 = 11'},
            ],
        },
    ]
    # Voor antwoord 20: twee opties, waarvan c20_a in ronde 3 zit (hoger plezier) en c20_b niet.
    # Voor antwoord 10: maar 1 kandidaat -> race gebruikt hem 1x, breinkrakers 4x, 5e breinkraker blijft leeg.
    kandidaten = [
        {'id': 'c10', 'bronbestand': 'a.json', 'question_en': 'Ten?', 'question_nl': 'Tien?', 'answer': 10, 'unit': 'u', 'plezier': 4},
        {'id': 'c20_a', 'bronbestand': 'a.json', 'question_en': 'Twenty A?', 'question_nl': 'Twintig A?', 'answer': 20, 'unit': 'u', 'plezier': 5},
        {'id': 'c20_b', 'bronbestand': 'b.json', 'question_en': 'Twenty B?', 'question_nl': 'Twintig B?', 'answer': 20, 'unit': 'u', 'plezier': 3},
    ]
    ronde3 = [{'questions': [{'id': 'c20_a', 'bronbestand': 'a.json'}]}]

    plekken = verzamel_vindplaatsen(correcties)
    assert len(plekken) == 8, f'verwacht 8 plekken (tekst overgeslagen), kreeg {len(plekken)}'

    res = zoek_en_wijs_toe(plekken, kandidaten, ronde3)
    # p1 (race, 10) -> c10; b1..b4 (breinkrakers, 10) -> c10; b5 -> None
    assert res[0]['vervanger']['id'] == 'c10'
    assert all(res[i]['vervanger']['id'] == 'c10' for i in range(1, 5))
    assert res[5]['vervanger'] is None
    # p2 en p3 (race, 20): niet in ronde 3 gaat voor -> p2 krijgt c20_b, p3 krijgt c20_a
    assert res[6]['vervanger']['id'] == 'c20_b'
    assert res[6]['vervanger']['bezet_in_ronde3'] is False
    assert [o['id'] for o in res[6]['andere_opties']] == ['c20_a']
    assert res[7]['vervanger']['id'] == 'c20_a'
    assert res[7]['vervanger']['bezet_in_ronde3'] is True

    # Test overige modi (max 1 per kandidaat) en sortering op plezier (hoog eerst).
    plekken_overig = [
        {'ids': ['a'], 'oud_en': '', 'oud_nl': 'A', 'oud_antwoord': 5, 'nieuw_antwoord': 6, 'status': 'schrappen',
         'bestand': 'lib.js', 'modus': 'library', 'puzzel_id': 'l1', 'vraag': 'q1', 'som_oud': '5 + 1 = 6'},
        {'ids': ['b'], 'oud_en': '', 'oud_nl': 'B', 'oud_antwoord': 5, 'nieuw_antwoord': 6, 'status': 'schrappen',
         'bestand': 'lib.js', 'modus': 'library', 'puzzel_id': 'l2', 'vraag': 'q1', 'som_oud': '5 + 2 = 7'},
    ]
    kand_overig = [
        {'id': 'k5_laag', 'bronbestand': 'a.json', 'question_en': 'Five low?', 'question_nl': 'Vijf laag?', 'answer': 5, 'unit': 'u', 'plezier': 2},
        {'id': 'k5_hoog', 'bronbestand': 'b.json', 'question_en': 'Five high?', 'question_nl': 'Vijf hoog?', 'answer': 5, 'unit': 'u', 'plezier': 5},
    ]
    res_overig = zoek_en_wijs_toe(plekken_overig, kand_overig, [])
    assert res_overig[0]['vervanger']['id'] == 'k5_hoog'
    assert res_overig[1]['vervanger']['id'] == 'k5_laag'

    tel = bereken_tellingen(res)
    assert tel['totaal'] == 8 and tel['met'] == 7 and tel['zonder'] == 1
    assert tel['per_modus']['race'] == {'totaal': 3, 'met': 3, 'zonder': 0}
    assert tel['per_modus']['breinkrakers'] == {'totaal': 5, 'met': 4, 'zonder': 1}
    assert '## Vervangers' in maak_markdown(res, tel)

    print('Zelftest geslaagd.')


def main():
    parser = argparse.ArgumentParser(description='Zoek vervangende vragen voor stap 2 zonder sommen te breken.')
    parser.add_argument('--droog', action='store_true', help='alleen tellingen tonen, niets schrijven')
    parser.add_argument('--zelftest', action='store_true', help='draai ingebouwde zelftest')
    args = parser.parse_args()

    if args.zelftest:
        return zelftest()

    correcties = lees_json(IN_CORRECTIES)
    ronde3 = lees_json(IN_RONDE3) if os.path.exists(IN_RONDE3) else []
    kandidaten, tel_kand = lees_kandidaten(lees_speelbank())

    plekken = verzamel_vindplaatsen(correcties)
    resultaten = zoek_en_wijs_toe(plekken, kandidaten, ronde3)
    tellingen = bereken_tellingen(resultaten)

    print(f"Goedgekeurde kandidaten: {len(kandidaten)} "
          f"(overgeslagen: {', '.join(f'{k} {n}' for k, n in sorted(tel_kand.items())) or 'niets'})")
    print(f"Plekken: {tellingen['totaal']} | Met vervanger: {tellingen['met']} | Zonder vervanger: {tellingen['zonder']}")
    for modus, stat in sorted(tellingen['per_modus'].items()):
        print(f"  - {modus}: {stat['totaal']} plekken, {stat['met']} met vervanger, {stat['zonder']} zonder vervanger")

    if args.droog:
        return

    with open(UIT_JSON, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(resultaten, f, ensure_ascii=False, indent=2)
        f.write('\n')

    md = maak_markdown(resultaten, tellingen)
    with open(UIT_MD, 'w', encoding='utf-8', newline='\n') as f:
        f.write(md)

    print(f"Geschreven: {os.path.relpath(UIT_JSON, WORTEL)} en {os.path.relpath(UIT_MD, WORTEL)}")


if __name__ == '__main__':
    main()
