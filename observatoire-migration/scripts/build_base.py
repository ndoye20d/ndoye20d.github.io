# -*- coding: utf-8 -*-
"""Construit la base de données ouverte de l'Observatoire (dossier data/base/).

A lancer depuis le dossier observatoire-migration :  python3 scripts/build_base.py
1. anonymise data/temoignages.json (aucun nom de personne dans les fichiers publics) ;
2. rattache chaque événement et chaque témoignage à la table de référence des lieux ;
3. écrit les tables en CSV, JSON et Excel, avec le dictionnaire des variables,
   les métadonnées (version, citation, licence) et le journal des versions.
Le script est idempotent : il peut être relancé après chaque mise à jour des données.
"""
import csv, datetime as dt, hashlib, json, os, re, sys

ICI = os.path.dirname(os.path.abspath(__file__))
RAC = os.path.dirname(ICI)
DATA = os.path.join(RAC, 'data')
BASE = os.path.join(DATA, 'base')
URL = 'https://ndoye20d.github.io/observatoire-migration/'
TITRE = 'Observatoire de la migration irrégulière au départ du Sénégal – base de données'


def lire(nom):
    with open(os.path.join(DATA, nom + '.json'), encoding='utf-8') as f:
        return json.load(f)


def ecrire_json(chemin, obj, indent=1):
    with open(chemin, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=indent)
        f.write('\n')


# ---------------------------------------------------------------- 1. anonymisation
def role_de(temoin):
    t = str(temoin or '')
    if t.startswith('Témoin '):
        t = t[len('Témoin '):]
        return t.split(',', 1)[1].strip() if ',' in t else ''
    if ',' not in t:
        return ''
    r = t.split(',', 1)[1].strip()
    return '' if re.search(r'\bans$', r) else r


def anonymiser():
    tg = lire('temoignages')
    n = 0
    for r in tg:
        role = role_de(r.get('temoin'))
        nouveau = 'Témoin ' + r['id'] + (', ' + role if role else '')
        if r.get('temoin') != nouveau:
            r['temoin'] = nouveau
            n += 1
    ecrire_json(os.path.join(DATA, 'temoignages.json'), tg, indent=None)
    return tg, n


# ---------------------------------------------------------------- 2. lieux
LIEUX = json.load(open(os.path.join(BASE, 'lieux_reference.json'), encoding='utf-8'))
NON_RATTACHES = set()


def rattacher(*textes):
    """Renvoie (lieu principal, tous les lieux) : le lieu cité en premier dans le texte."""
    txt = ' | '.join(str(t or '') for t in textes).lower()
    trouves = []
    for l in LIEUX:
        pos = [txt.find(a) for a in l['alias'] if a in txt]
        if pos:
            trouves.append((min(pos), l['lieu_id']))
    trouves.sort()
    ids = []
    for _, i in trouves:
        if i not in ids:
            ids.append(i)
    if not ids:
        return '', ''
    return ids[0], ';'.join(ids)


# ---------------------------------------------------------------- 3. tables
def statut_source(fiab):
    f = str(fiab or '').lower()
    if 'officiel' in f or 'autorité' in f:
        return 'Officielle'
    if 'ong' in f or 'organisation' in f:
        return 'Organisation internationale ou ONG'
    return 'Presse (à recouper)'


def construire(tg):
    ev = lire('evenements')
    evenements = []
    for e in ev:
        lp, ls = rattacher(e.get('commune'))
        if not lp:
            lp, ls = rattacher(e.get('departement'), e.get('region'))
            if not lp: NON_RATTACHES.add(e.get('commune'))
        evenements.append({
            'id': e['id'], 'date': e.get('date', ''), 'date_fin': e.get('date_fin', ''), 'annee': str(e.get('date', ''))[:4],
            'type': e.get('type', ''), 'lieu_id': lp, 'lieux_cites': ls, 'lieu_texte': e.get('commune', ''),
            'departement': e.get('departement', ''), 'region': e.get('region', ''), 'lat': e.get('lat'), 'lon': e.get('lon'),
            'a_bord': e.get('a_bord'), 'morts_disparus': e.get('morts_disparus'), 'rescapes': e.get('rescapes'),
            'interceptes_secourus': e.get('interceptes_secourus'), 'autorite': e.get('autorite', ''),
            'description': e.get('description', ''), 'type_source': e.get('fiabilite', ''),
            'statut_validation': statut_source(e.get('fiabilite')), 'source': e.get('source', ''), 'url': e.get('url', ''),
        })
    temoignages = []
    for t in tg:
        lp, _ = rattacher(t.get('lieu'))
        if not lp:
            lp, _ = rattacher(t.get('region'))
            if not lp: NON_RATTACHES.add(t.get('lieu'))
        temoignages.append({
            'id': t['id'], 'date': t.get('date', ''), 'date_approximative': 'oui' if t.get('date_approx') else 'non',
            'role': role_de(t.get('temoin')), 'sexe': t.get('sexe', ''), 'age': t.get('age'), 'groupe': t.get('groupe', ''),
            'profil': t.get('profil', ''), 'lieu_id': lp, 'lieu': t.get('lieu', ''), 'region': t.get('region', ''),
            'resume': t.get('resume', ''), 'themes': ' ; '.join(t.get('themes') or []),
            'intention_partir': t.get('intention_partir', ''), 'mots_cles': ' ; '.join(t.get('mots') or []),
            'citation': t.get('citation', ''), 'source': t.get('source', ''), 'url': t.get('url', ''),
        })
    indicateurs = [{k: i.get(k) for k in ['id', 'indicateur', 'categorie', 'zone', 'periode_debut', 'periode_fin', 'annee',
                                         'valeur', 'unite', 'statut', 'source', 'url', 'note']} for i in lire('indicateurs')]
    for i in indicateurs:
        i['statut_validation'] = i.pop('statut')
    mesures = [{k: m.get(k, '') for k in ['id', 'date', 'acteur', 'type', 'cadre', 'mesure', 'budget', 'suivi', 'source', 'url']}
               for m in lire('mesures')]
    sources = [{k: s.get(k, '') for k in ['id', 'source', 'categorie', 'url', 'frequence', 'suivi']} for s in lire('sources')]
    actualites = [{k: a.get(k, '') for k in ['id', 'date', 'categorie', 'titre', 'resume', 'region', 'source', 'url']}
                  for a in lire('actualites')]
    routes = [{'id': r['id'], 'route': r.get('route', ''), 'description': r.get('description', ''), 'periode': r.get('periode', ''),
               'risque': r.get('risque', ''), 'statut': r.get('statut', ''), 'mode': r.get('mode', ''),
               'trace_lonlat': json.dumps(r.get('trace') or [])} for r in lire('routes')]
    regions = [{'region': r['region'], 'code': r.get('code', ''), 'role': r.get('role', ''), 'intensite_0_3': r.get('score'),
                'localites': r.get('localites', ''), 'lat': r.get('lat'), 'lon': r.get('lon')} for r in lire('regions')]
    lieux = []
    for l in LIEUX:
        lieux.append({'lieu_id': l['lieu_id'], 'nom': l['nom'], 'commune': l['commune'], 'departement': l['departement'],
                      'region': l['region'], 'lat': l['lat'], 'lon': l['lon'], 'precision': l['precision'],
                      'nb_evenements': sum(1 for e in evenements if l['lieu_id'] in e['lieux_cites'].split(';')),
                      'nb_temoignages': sum(1 for t in temoignages if t['lieu_id'] == l['lieu_id'])})
    return {'evenements': evenements, 'indicateurs': indicateurs, 'temoignages': temoignages, 'mesures': mesures,
            'lieux': lieux, 'regions': regions, 'routes': routes, 'sources': sources, 'actualites': actualites}


# ---------------------------------------------------------------- 4. dictionnaire
TABLES = {
    'evenements': ('Événements', 'Départs, naufrages, interceptions, sauvetages, rapatriements et démantèlements de réseaux, un événement par ligne.', 'date'),
    'indicateurs': ('Indicateurs', 'Séries chiffrées : arrivées aux Canaries, mortalité, interceptions, rapatriements, poursuites judiciaires.', 'periode_debut'),
    'temoignages': ('Témoignages', 'Témoignages de jeunes candidats au départ, de rapatriés et de proches, anonymisés, codés par thème.', 'date'),
    'mesures': ('Réponses publiques', 'Mesures et annonces des pouvoirs publics et des partenaires depuis 2005.', 'date'),
    'lieux': ('Lieux (référentiel)', 'Table de référence des localités citées, avec coordonnées et rattachement administratif.', None),
    'regions': ('Régions', 'Rôle des 14 régions du Sénégal dans les départs et intensité observée.', None),
    'routes': ('Routes', 'Routes migratoires suivies, période d’activité, niveau de risque et tracé.', None),
    'sources': ('Sources suivies', 'Sources officielles, internationales et médiatiques suivies par l’Observatoire.', None),
    'actualites': ('Actualités', 'Fil d’information daté, avec résumé et lien vers l’article d’origine.', 'date'),
}
V = {
    'id': ('texte', 'Identifiant stable de la ligne'), 'date': ('date AAAA-MM-JJ', 'Date de l’événement ou de la publication'),
    'date_fin': ('date AAAA-MM-JJ', 'Date de fin, pour un événement qui s’étale sur plusieurs jours'), 'annee': ('entier', 'Année'),
    'type': ('catégorie', 'Type d’événement ou de mesure'), 'lieu_id': ('texte', 'Lieu principal, renvoie à la table lieux'),
    'lieux_cites': ('texte', 'Tous les lieux cités, séparés par « ; »'), 'lieu_texte': ('texte', 'Lieu tel qu’indiqué par la source'),
    'departement': ('texte', 'Département'), 'region': ('texte', 'Région administrative'), 'lat': ('décimal', 'Latitude (WGS 84)'),
    'lon': ('décimal', 'Longitude (WGS 84)'), 'a_bord': ('entier', 'Nombre de personnes à bord'),
    'morts_disparus': ('entier', 'Morts et disparus'), 'rescapes': ('entier', 'Rescapés'),
    'interceptes_secourus': ('entier', 'Personnes interceptées ou secourues'), 'autorite': ('texte', 'Autorité ou organisation qui rapporte le bilan'),
    'description': ('texte', 'Description courte'), 'type_source': ('catégorie', 'Nature de la source : Officiel, Autorité locale, ONG / organisation internationale, Presse'),
    'statut_validation': ('catégorie', 'Niveau de validation de la donnée (voir la méthodologie)'), 'source': ('texte', 'Source principale'),
    'url': ('lien', 'Lien vers la source'), 'indicateur': ('texte', 'Nom de l’indicateur'), 'categorie': ('catégorie', 'Catégorie'),
    'zone': ('texte', 'Zone géographique couverte'), 'periode_debut': ('date AAAA-MM-JJ', 'Début de la période'),
    'periode_fin': ('date AAAA-MM-JJ', 'Fin de la période'), 'valeur': ('nombre', 'Valeur'), 'unite': ('texte', 'Unité'),
    'note': ('texte', 'Précision méthodologique'), 'date_approximative': ('oui/non', 'La date est approximative (mois ou année)'),
    'role': ('texte', 'Métier ou situation du témoin (aucun nom n’est publié)'), 'sexe': ('F/M', 'Sexe'), 'age': ('entier', 'Âge déclaré'),
    'groupe': ('catégorie', 'Jeune (moins de 35 ans) ou proche / acteur'), 'profil': ('catégorie', 'Profil du témoin'),
    'lieu': ('texte', 'Localité du témoin'), 'resume': ('texte', 'Résumé du témoignage ou de l’article'),
    'themes': ('liste', 'Thèmes codés, séparés par « ; »'), 'intention_partir': ('catégorie', 'Intention de (re)partir : Oui, Non, Incertain'),
    'mots_cles': ('liste', 'Mots-clés, séparés par « ; »'), 'citation': ('texte', 'Citation courte rapportée par la source'),
    'acteur': ('texte', 'Institution à l’origine de la mesure'), 'cadre': ('catégorie', 'National, bilatéral ou multilatéral'),
    'mesure': ('texte', 'Contenu de la mesure'), 'budget': ('texte', 'Budget annoncé, s’il est connu'), 'suivi': ('catégorie', 'État de mise en œuvre'),
    'nom': ('texte', 'Nom usuel de la localité'), 'commune': ('texte', 'Commune'),
    'precision': ('catégorie', 'Précision des coordonnées : localité, approximative, région, aucune'),
    'nb_evenements': ('entier', 'Nombre d’événements rattachés'), 'nb_temoignages': ('entier', 'Nombre de témoignages rattachés'),
    'code': ('texte', 'Code court de la région'), 'intensite_0_3': ('entier 0–3', 'Intensité observée des départs (0 = nulle, 3 = forte)'),
    'localites': ('texte', 'Principales localités concernées'), 'route': ('texte', 'Nom de la route'), 'periode': ('texte', 'Périodes d’activité'),
    'risque': ('catégorie', 'Niveau de risque'), 'statut': ('catégorie', 'Statut actuel de la route'), 'mode': ('catégorie', 'Mer ou terre'),
    'trace_lonlat': ('JSON', 'Tracé simplifié [[longitude, latitude], …]'), 'frequence': ('texte', 'Fréquence de publication'),
    'titre': ('texte', 'Titre'),
}


def dictionnaire(tables):
    out = []
    for t, rows in tables.items():
        for k in (rows[0].keys() if rows else []):
            ty, de = V.get(k, ('texte', ''))
            if t == 'regions' and k == 'role':
                de = 'Rôle dans les départs (départ, transit, origine)'
            if t == 'actualites' and k == 'categorie':
                de = 'Rubrique de l’actualité'
            out.append({'table': t, 'variable': k, 'type': ty, 'description': de})
    return out


# ---------------------------------------------------------------- 5. écriture
def couverture(rows, champ):
    if not champ:
        return ''
    d = sorted(str(r.get(champ) or '')[:10] for r in rows if r.get(champ))
    return (d[0] + ' – ' + d[-1]) if d else ''


def main():
    tg, n_anon = anonymiser()
    tables = construire(tg)
    dico = dictionnaire(tables)
    os.makedirs(os.path.join(BASE, 'csv'), exist_ok=True)
    for t, rows in tables.items():
        with open(os.path.join(BASE, 'csv', t + '.csv'), 'w', encoding='utf-8-sig', newline='') as f:
            w = csv.DictWriter(f, fieldnames=list(rows[0].keys()), delimiter=';')
            w.writeheader()
            for r in rows:
                w.writerow({k: ('' if v is None else v) for k, v in r.items()})
        ecrire_json(os.path.join(BASE, t + '.json'), rows, indent=None)
    ecrire_json(os.path.join(BASE, 'dictionnaire.json'), dico)

    empreinte = hashlib.sha256(json.dumps(tables, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:12]
    jpath = os.path.join(BASE, 'journal.json')
    journal = json.load(open(jpath, encoding='utf-8')) if os.path.exists(jpath) else []
    today = dt.date.today().isoformat()
    comptes = {t: len(r) for t, r in tables.items()}
    if not journal or journal[0]['empreinte'] != empreinte:
        avant = journal[0]['lignes'] if journal else {}
        diff = [f"{TABLES[t][0]} : {n - avant.get(t, 0):+d}" for t, n in comptes.items() if n != avant.get(t, 0)]
        note = 'Première version de la base ouverte.' if not journal else ('Mise à jour des données. ' + ' ; '.join(diff) if diff else 'Corrections et compléments.')
        journal = [e for e in journal if e['version'] != today]
        journal.insert(0, {'version': today, 'empreinte': empreinte, 'lignes': comptes, 'note': note})
        ecrire_json(jpath, journal)
    version = journal[0]['version']
    meta = {
        'titre': TITRE, 'editeur': 'Impact ON', 'version': version, 'date_mise_a_jour': version, 'url': URL,
        'licence': 'CC BY 4.0', 'licence_url': 'https://creativecommons.org/licenses/by/4.0/deed.fr',
        'contact': 'ndoye20d@gmail.com',
        'citation': f"Impact ON ({version[:4]}). {TITRE}, version {version}. {URL}",
        'tables': [{'id': t, 'nom': TABLES[t][0], 'description': TABLES[t][1], 'lignes': len(rows),
                    'variables': len(rows[0]) if rows else 0, 'couverture': couverture(rows, TABLES[t][2])} for t, rows in tables.items()],
    }
    ecrire_json(os.path.join(BASE, 'metadonnees.json'), meta)
    ecrire_json(os.path.join(BASE, 'base_complete.json'), {'metadonnees': meta, 'dictionnaire': dico, **tables}, indent=None)
    excel(tables, dico, meta, journal)
    print(json.dumps({'version': version, 'temoins_anonymises': n_anon, 'lignes': comptes,
                      'lieux_non_rattaches': sorted(NON_RATTACHES)}, ensure_ascii=False))


def excel(tables, dico, meta, journal):
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment
    wb = Workbook()
    ws = wb.active
    ws.title = 'Lisez-moi'
    lignes = [(meta['titre'], True), ('', False), ('Éditeur : Impact ON', False), ('Version : ' + meta['version'], False),
              ('Site : ' + URL, False), ('Licence : CC BY 4.0 (réutilisation libre, avec mention de la source)', False),
              ('Citation recommandée : ' + meta['citation'], False), ('Contact : ' + meta['contact'], False), ('', False),
              ('Tables', True)]
    lignes += [(f"{t['nom']} ({t['lignes']} lignes) : {t['description']}", False) for t in meta['tables']]
    lignes += [('', False), ('Précautions', True),
               ('Les bilans humains sont provisoires et peuvent diverger selon les sources ; la colonne statut_validation indique le niveau de vérification.', False),
               ('Les témoignages sont anonymisés : aucun nom de personne n’est publié.', False),
               ('Méthodologie complète : onglet « Données » du site.', False)]
    for i, (txt, gras) in enumerate(lignes, 1):
        c = ws.cell(row=i, column=1, value=txt)
        c.font = Font(name='Arial', bold=gras, size=13 if i == 1 else 10, color='1F3A5F' if gras else '1B2430')
    ws.column_dimensions['A'].width = 140
    entete = PatternFill('solid', fgColor='1F6F9F')

    def feuille(nom, rows):
        s = wb.create_sheet(nom[:31])
        cols = list(rows[0].keys())
        s.append(cols)
        for r in rows:
            s.append([r.get(k) for k in cols])
        for c in s[1]:
            c.font = Font(name='Arial', bold=True, color='FFFFFF')
            c.fill = entete
        for row in s.iter_rows(min_row=2):
            for c in row:
                c.font = Font(name='Arial', size=10)
                c.alignment = Alignment(vertical='top', wrap_text=False)
        for i, k in enumerate(cols, 1):
            larg = max(len(str(k)), *(min(len(str(r.get(k) or '')), 60) for r in rows))
            s.column_dimensions[s.cell(row=1, column=i).column_letter].width = min(max(larg + 2, 8), 62)
        s.freeze_panes = 'A2'
        s.auto_filter.ref = s.dimensions

    for t, rows in tables.items():
        feuille(t, rows)
    feuille('dictionnaire', dico)
    feuille('journal', [{'version': j['version'], 'note': j['note']} for j in journal])
    wb.save(os.path.join(BASE, 'observatoire_migration_base.xlsx'))


if __name__ == '__main__':
    main()
