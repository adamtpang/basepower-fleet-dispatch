"""Writes data/field/sample-units.csv: MADE-UP units for trying the field line with every step and with crews.

Run from the repo root: python scripts/field-sample.py
Nothing here is real. The ZIP codes are real Austin ZIP codes; the crews, dates and timings are invented with a fixed
seed so the file is the same every time. It exists so the stations that public records cannot fill
(signed, site, installed, permission to operate) and the crew table can be seen working.
"""
import datetime as dt, pathlib, random

OUT = pathlib.Path(__file__).resolve().parents[1] / 'data' / 'field' / 'sample-units.csv'
ZIPS = ['78704', '78731', '78745', '78746', '78749', '78757', '78759']
CREWS = {'Crew A': 1.0, 'Crew B': 1.15, 'Crew C': 0.9, 'Crew D': 1.6}   # D is made slow on purpose, so the crew table has something to show
AS_OF = dt.date(2026, 11, 30)


def main():
    rnd, rows = random.Random(20261201), ['unit_id,zip,crew,signed,site,applied,permit,installed,inspection,pto']
    for n in range(1, 241):
        crew = rnd.choice(list(CREWS)); slow = CREWS[crew]
        d = dt.date(2026, 7, 1) + dt.timedelta(days=rnd.randint(0, 140))
        steps = [d]
        for lo, hi, scale in ((1, 6, 1), (2, 9, 1), (9, 22, 1), (4, 20, slow), (3, 14, slow), (5, 25, 1)):
            steps.append(steps[-1] + dt.timedelta(days=round(rnd.randint(lo, hi) * scale)))
        if rnd.random() < 0.06:                       # a few units stall after the permit
            steps = steps[:4]
        cells = [s.isoformat() if s <= AS_OF else '' for s in steps] + [''] * (7 - len(steps))
        rows.append(','.join(['S%03d' % n, rnd.choice(ZIPS), crew] + cells))
    OUT.write_text('\n'.join(rows) + '\n', encoding='utf-8', newline='\n')
    print(OUT, len(rows) - 1, 'made-up units')


if __name__ == '__main__':
    main()
