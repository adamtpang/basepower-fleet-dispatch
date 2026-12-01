"""Builds data/field/austin-tx.units.json: Base Power's Austin installs as units for the field line.

Run from the repo root: python scripts/field-units.py          (fetches the city's open data)
                        python scripts/field-units.py --cached (reuses the last download)

Source: City of Austin, "Issued Construction Permits" (data.austintexas.gov, dataset 3syk-w9eu): electrical permits,
work class "Auxiliary Power", contractor name containing "BASE POWER", issued on or after 1 July 2026.

What is published for each unit: a ZIP code and up to three dates (applied, permit issued, final inspection).
Nothing else. No street address, permit number, coordinates, owner or contractor contact is written out.
A ZIP code with fewer than MIN_ZIP units is written as "other". The map uses one point per ZIP code, the average
position of that ZIP's units, and only for ZIP codes with at least MIN_ZIP units.
"""
import collections, datetime as dt, json, pathlib, sys, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
CACHE = ROOT / 'analysis' / 'cache' / 'permits' / 'austin-base-units.json'
OUT = ROOT / 'data' / 'field' / 'austin-tx.units.json'
API = 'https://data.austintexas.gov/resource/3syk-w9eu.json'
DATASET = 'https://data.austintexas.gov/Building-and-Development/Issued-Construction-Permits/3syk-w9eu'
START = '2026-07-01'
MIN_ZIP = 15


def fetch():
    q = urllib.parse.urlencode({
        '$select': 'applieddate,issue_date,completed_date,status_current,statusdate,original_zip,latitude,longitude',
        '$where': "work_class='Auxiliary Power' and upper(contractor_company_name) like '%BASE POWER%' and issue_date >= '" + START + "'",
        '$limit': 50000})
    with urllib.request.urlopen(urllib.request.Request(API + '?' + q, headers={'User-Agent': 'field-units'}), timeout=120) as r:
        rows = json.load(r)
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    CACHE.write_text(json.dumps(rows), encoding='utf-8')
    return rows


def build(raw):
    day = lambda s: s[:10] if s else None
    per_zip = collections.Counter((x.get('original_zip') or '')[:5] for x in raw)
    keep = {z for z, n in per_zip.items() if z and n >= MIN_ZIP}
    units, spots = [], collections.defaultdict(list)
    for x in raw:
        if not x.get('applieddate') or not x.get('issue_date'):
            continue
        z = (x.get('original_zip') or '')[:5]
        z = z if z in keep else 'other'
        final = day(x.get('completed_date')) if x.get('status_current') == 'Final' else None
        units.append([z, day(x['applieddate']), day(x['issue_date']), final])
        if z != 'other' and x.get('latitude') and x.get('longitude'):
            spots[z].append((float(x['latitude']), float(x['longitude'])))
    units.sort(key=lambda u: (u[2], u[1], u[0], u[3] or ''))  # by date, so the file order says nothing about the source rows
    zips = {z: [round(sum(p[0] for p in ps) / len(ps), 3), round(sum(p[1] for p in ps) / len(ps), 3)] for z, ps in sorted(spots.items())}
    as_of = max(day(x['statusdate']) for x in raw if x.get('statusdate'))
    return {
        'asOf': as_of, 'built': dt.date.today().isoformat(), 'process': 'austin-tx',
        'source': {'title': 'City of Austin, Issued Construction Permits', 'url': DATASET,
                   'filter': 'Electrical permits, work class "Auxiliary Power", contractor name contains "BASE POWER", issued from 1 July 2026'},
        'privacy': 'Each unit is a ZIP code and up to three dates. No address, permit number or coordinates. ZIP codes with fewer than %d units are written as "other".' % MIN_ZIP,
        'columns': ['zip', 'applied', 'permit', 'inspection'], 'units': units, 'zipPoints': zips,
    }


def main():
    raw = json.loads(CACHE.read_text(encoding='utf-8')) if '--cached' in sys.argv else fetch()
    d = build(raw)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(d, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
    print('as of', d['asOf'], '| units', len(d['units']), '| ZIP codes on the map', len(d['zipPoints']), '| written as other', sum(1 for u in d['units'] if u[0] == 'other'), '|', OUT.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
