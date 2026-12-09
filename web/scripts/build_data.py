"""Genera src/data/countries.json cruzando world-atlas (mapa) con mledoze/countries
(fronteras, nombres, coordenadas) y World Bank (poblacion, salud, PIB, aire, urbanizacion).
Uso: python3 scripts/build_data.py <carpeta_con_descargas>"""
import json, math, sys, os
src = sys.argv[1]
atlas = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'node_modules/world-atlas/countries-110m.json')))
geoms = atlas['objects']['countries']['geometries']
mle = json.load(open(f'{src}/countries.json'))
by_n = {c['ccn3']: c for c in mle if c.get('ccn3')}

def wb(name):
    out = {}
    for r in json.load(open(f'{src}/wb_{name}.json'))[1]:
        if r['value'] is not None and r['countryiso3code']:
            out[r['countryiso3code']] = (r['value'], r['date'])
    return out
pop, health, air, gdp, urban, life = (wb(n) for n in ['pop', 'health', 'air', 'gdp', 'urban', 'life'])
# Sin dato en el Banco Mundial (poblacion aprox. 2024-2025)
POP_FALLBACK = {'TWN': 23_400_000, 'ESH': 590_000, 'PRK': 26_500_000, 'ERI': 3_600_000, 'SOM': 19_000_000}
countries, missing = [], []

def entry(c, gid, name, marker=False):
    k = c['cca3']
    p = pop.get(k, (POP_FALLBACK.get(k), None))[0]
    if not p: return None
    lat, lng = c['latlng']
    area = c.get('area') or 1
    def v(d, default): return d.get(k, (default,))[0]
    he, li, ur, gd = v(health, None), v(life, None), v(urban, None), v(gdp, None)
    reg = c['region']; sub = c.get('subregion', '')
    gd = gd if gd is not None else {'Africa': 2500, 'Asia': 6000, 'Europe': 35000, 'Americas': 9000, 'Oceania': 8000}.get(reg, 5000)
    he = he if he is not None else gd * 0.06
    li = li if li is not None else 70
    ur = ur if ur is not None else 55
    hc = 0.6 * (math.log10(max(he, 20)) - 1.3) / (math.log10(10000) - 1.3) * 100 + 0.4 * max(0, min(1, (li - 50) / 35)) * 100
    hc = round(max(5, min(98, hc)))
    pax = air.get(k, (None,))[0]
    if pax is None: pax = p * (0.05 + gd / 60000)
    temp = round(100 * max(0, min(1, (30 - 0.42 * abs(lat) - (6 if abs(lat) > 55 else 0)) / 30 + 0.12)))
    e = dict(
        id=k, m=gid, name=name, es=c['translations'].get('spa', {}).get('common', name),
        pop=int(p), area=round(area), lat=round(lat, 2), lng=round(lng, 2),
        borders=c.get('borders', []), region=reg, sub=sub, landlocked=c.get('landlocked', False),
        flag=c.get('flag', ''), hc=hc, temp=temp, urban=round(ur), gdp=round(gd), air=int(pax), life=round(li, 1))
    if marker: e['marker'] = True
    return e

for g in geoms:
    gid = g.get('id'); name = g['properties']['name']
    c = by_n.get(gid)
    if not c: missing.append((gid, name, 'sin mledoze')); continue
    e = entry(c, gid, name)
    if e is None: missing.append((gid, name, 'sin poblacion')); continue
    countries.append(e)
atlas_ids = {g.get('id') for g in geoms}
# paises independientes demasiado pequenos para el mapa de 110 m: se juegan como marcadores
for c in mle:
    if c.get('ccn3') and c['ccn3'] not in atlas_ids and c.get('independent'):
        e = entry(c, c['ccn3'], c['name']['common'], marker=True)
        if e: countries.append(e)
ids = {c['id'] for c in countries}
for c in countries: c['borders'] = [b for b in c['borders'] if b in ids]
json.dump(dict(source='World Bank (poblacion 2025, ultimos datos disponibles), mledoze/countries, Natural Earth/world-atlas', countries=countries),
          open(os.path.join(os.path.dirname(__file__), '..', 'src/data/countries.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(countries), 'paises; poblacion mundial', sum(c['pop'] for c in countries))
print('omitidos:', missing)
