"""Builds the Austin permit clock: data/permit-clock.json and the page permits.html.

Run from the repo root: python scripts/permit-clock.py          (fetches the city's open data)
                        python scripts/permit-clock.py --cached (reuses the last download)

Source: City of Austin, "Issued Construction Permits" (data.austintexas.gov, dataset 3syk-w9eu), electrical
permits with work class "Auxiliary Power" applied for since 1 Jan 2025.

What is counted as Base Power: rows whose contractor name contains "BASE POWER". That is a name match on a public
record, not a list from Base.

Privacy: the download has street addresses. Nothing below the ZIP code is written to the JSON or the page, and a
ZIP is shown only when it has at least MIN_ZIP permits.
"""
import collections, datetime as dt, html, json, pathlib, re, statistics, sys, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
CACHE = ROOT / 'analysis' / 'cache' / 'permits' / 'austin-aux-power.json'
API = 'https://data.austintexas.gov/resource/3syk-w9eu.json'
DATASET = 'https://data.austintexas.gov/Building-and-Development/Issued-Construction-Permits/3syk-w9eu'
FIELDS = 'contractor_company_name,applieddate,issue_date,completed_date,status_current,statusdate,original_zip,description,permit_class_mapped'
START = dt.date(2026, 7, 1)      # Base's Austin permits before July 2026 are a handful; the clock starts when volume does
MIN_ZIP = 15
MIN_SHARE = 15
WINDOWS = (30, 45, 60, 90)       # days after the permit is issued


def day(s):
    return dt.date.fromisoformat(s[:10]) if s else None


def fetch():
    q = urllib.parse.urlencode({'$select': FIELDS, '$where': "work_class='Auxiliary Power' and applieddate >= '2025-01-01'", '$limit': 50000})
    with urllib.request.urlopen(urllib.request.Request(API + '?' + q, headers={'User-Agent': 'permit-clock'}), timeout=120) as r:
        rows = json.load(r)
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    CACHE.write_text(json.dumps(rows), encoding='utf-8')
    return rows


def med(a):
    return statistics.median(a) if a else None


def pct(a, p):
    a = sorted(a)
    return a[min(len(a) - 1, int(len(a) * p))] if a else None


def done_within(rows, as_of, window):
    """Share of permits that reached final inspection within `window` days of being issued.
    Only permits issued at least `window` days before `as_of` are counted, so a young permit is never scored as late."""
    old = [r for r in rows if (as_of - r['issued']).days >= window]
    hit = [r for r in old if r['final'] and (r['final'] - r['issued']).days <= window]
    return {'eligible': len(old), 'done': len(hit), 'share': round(len(hit) / len(old), 4) if old else None}


def shape(raw):
    out = []
    for x in raw:
        issued, applied = day(x.get('issue_date')), day(x.get('applieddate'))
        if not issued or not applied:
            continue
        name = (x.get('contractor_company_name') or '').strip()
        desc = (x.get('description') or '').upper()
        out.append({'who': name, 'base': 'BASE POWER' in name.upper(), 'battery': 'BATTER' in desc, 'applied': applied, 'issued': issued,
                    'final': day(x.get('completed_date')) if x.get('status_current') == 'Final' else None, 'status': x.get('status_current'),
                    'zip': (x.get('original_zip') or '')[:5], 'home': x.get('permit_class_mapped') == 'Residential'})
    return out


def summary(rows, as_of):
    s1 = [(r['issued'] - r['applied']).days for r in rows]
    s2 = [(r['final'] - r['issued']).days for r in rows if r['final']]
    return {'permits': len(rows), 'step1': {'median': med(s1), 'p90': pct(s1, .9)}, 'step2Finished': {'n': len(s2), 'median': med(s2), 'p90': pct(s2, .9)},
            'within': {str(w): done_within(rows, as_of, w) for w in WINDOWS}}


def build(raw, as_of=None):
    rows = shape(raw)
    as_of = as_of or max(day(x['statusdate']) for x in raw if x.get('statusdate'))
    early = [r for r in rows if r['base'] and r['issued'] < START]
    base = [r for r in rows if r['base'] and r['issued'] >= START]
    peers = [r for r in rows if not r['base'] and r['battery'] and r['home'] and r['issued'] >= dt.date(2026, 1, 1)]
    open_ = [r for r in base if r['status'] == 'Active']
    ages = [(as_of - r['issued']).days for r in open_]
    buckets = [('0 to 30 days', 0, 30), ('31 to 60 days', 31, 60), ('61 to 90 days', 61, 90), ('Over 90 days', 91, 10 ** 6)]
    weeks = collections.Counter((r['issued'] - dt.timedelta(days=r['issued'].weekday())).isoformat() for r in base)
    months = []
    for m in sorted({r['issued'].strftime('%Y-%m') for r in base}):
        rs = [r for r in base if r['issued'].strftime('%Y-%m') == m]
        s = summary(rs, as_of)
        months.append({'month': m, 'issued': len(rs), 'step1Median': s['step1']['median'], 'step1P90': s['step1']['p90'], 'final': sum(1 for r in rs if r['final']), 'within45': s['within']['45'], 'within60': s['within']['60']})
    zips = []
    for z, n in collections.Counter(r['zip'] for r in base).most_common():
        if n < MIN_ZIP or not z:
            continue
        rs = [r for r in base if r['zip'] == z]
        s = summary(rs, as_of)
        zips.append({'zip': z, 'permits': n, 'step1Median': s['step1']['median'], 'within45': s['within']['45'], 'open': sum(1 for r in rs if r['status'] == 'Active')})
    hist = collections.Counter(min((r['issued'] - r['applied']).days, 40) for r in base)
    names = collections.Counter(r['who'] or 'No contractor named' for r in peers)
    return {
        'asOf': as_of.isoformat(), 'built': dt.date.today().isoformat(), 'start': START.isoformat(),
        'source': {'title': 'City of Austin, Issued Construction Permits', 'url': DATASET, 'filter': 'Electrical permits, work class "Auxiliary Power", contractor name contains "BASE POWER"'},
        'base': summary(base, as_of), 'baseEarlier': len(early),
        'open': {'total': len(open_), 'medianAge': med(ages), 'buckets': [{'label': l, 'n': sum(1 for a in ages if lo <= a <= hi)} for l, lo, hi in buckets]},
        'weeks': [{'week': w, 'issued': n} for w, n in sorted(weeks.items())], 'months': months, 'zips': zips,
        'step1Histogram': [{'days': d, 'n': hist.get(d, 0)} for d in range(0, 41)],
        'peers': {'label': 'Other installers, home battery permits issued in 2026', 'installers': len(names), 'largest': [{'name': k, 'permits': v} for k, v in names.most_common(3)], **summary(peers, as_of)},
        'notShown': ['Street addresses and permit numbers are left out. ZIP codes appear only with at least %d permits.' % MIN_ZIP],
    }


# ---- the page ---------------------------------------------------------------------------------------------------
def num(v):
    """A whole number of days without a trailing .0, or a dash when there is nothing to report."""
    return '-' if v is None else ('%d' % v if float(v).is_integer() else '%.1f' % v)


def fmt_day(iso):
    d = dt.date.fromisoformat(iso)
    return '%d %s %d' % (d.day, d.strftime('%B'), d.year)


def share(w):
    # Fewer than MIN_SHARE permits old enough to judge is not a percentage worth printing.
    return '%d%%' % round(w['share'] * 100) if w and w['share'] is not None and w['eligible'] >= MIN_SHARE else 'too few yet'


def bars(items, value, label, w=640, h=170, color='#0f62fe', every=1):
    top = max(value(i) for i in items) or 1
    n, l, b = len(items), 6, h - 24
    bw = (w - l * 2) / n
    out = ['<svg viewBox="0 0 %d %d" width="%d" height="%d" role="presentation">' % (w, h, w, h)]
    for k, it in enumerate(items):
        v = value(it)
        bh = (b - 14) * v / top
        out.append('<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" fill="%s"/>' % (l + k * bw + 1, b - bh, max(bw - 2, 1), bh, color))
        if k % every == 0:
            out.append('<text x="%.1f" y="%d" text-anchor="middle">%s</text>' % (l + k * bw + bw / 2, h - 6, html.escape(label(it))))
    out.append('<line x1="%d" x2="%d" y1="%d" y2="%d" stroke="#8d8d8d"/></svg>' % (l, w - l, b, b))
    return ''.join(out)


def tile(k, v, small=''):
    return '<div class="cds--tile kpi"><p class="k">%s</p><p class="v">%s%s</p></div>' % (k, v, '<small>%s</small>' % small if small else '')


def table(head, rows):
    th = ''.join('<th><div class="cds--table-header-label">%s</div></th>' % h for h in head)
    tr = ''.join('<tr>%s</tr>' % ''.join('<td>%s</td>' % c for c in r) for r in rows)
    return '<div class="table-scroll"><table class="cds--data-table cds--data-table--md ledger pc-table"><thead><tr>%s</tr></thead><tbody>%s</tbody></table></div>' % (th, tr)


def render(d, shell):
    b, o, p = d['base'], d['open'], d['peers']
    w60, w45 = b['within']['60'], b['within']['45']
    over90 = next(x['n'] for x in o['buckets'] if x['label'].startswith('Over'))
    mname = lambda m: dt.date.fromisoformat(m + '-01').strftime('%B')
    dd = lambda v: num(v) + ' days' if v is not None else 'none yet'   # a group with no permits has no median
    say = ('Since July 2026 the City of Austin has issued %s electrical permits to Base Power for home batteries. The city takes a median of %d days to issue one. '
           'After that, %s pass final inspection within 60 days and %s within 90.' % (format(b['permits'], ','), b['step1']['median'], share(w60), share(b['within']['90'])))
    month_rows = [[mname(m['month']), format(m['issued'], ','), dd(m['step1Median']), dd(m['step1P90']), share(m['within45']), share(m['within60'])] for m in d['months']]
    zip_rows = [[z['zip'], z['permits'], dd(z['step1Median']), share(z['within45']), z['open']] for z in d['zips']]
    peer_rows = [['Base Power', format(b['permits'], ','), dd(b['step1']['median']), dd(b['step1']['p90']), share(b['within']['60'])],
                 ['%d other installers' % p['installers'], p['permits'], dd(p['step1']['median']), dd(p['step1']['p90']), share(p['within']['60'])]]
    slow = max(d['months'], key=lambda m: m['step1Median'])
    body = '''
  <h1>Base Power's Austin permit clock.</h1>
  <p class="say">%(say)s</p>
  <p class="pc-by">Built by <a class="cds--link" href="https://github.com/adamtpang">Adam Pang</a> from the city's public permit records, as of %(asof)s. Independent. Not affiliated with or endorsed by Base Power or the City of Austin.</p>

  <section aria-labelledby="h-now">
    <h2 id="h-now">Where it stands</h2>
    <div class="kpis pc-kpis">%(kpis)s</div>
    <p class="call calm">A home battery needs a city electrical permit before it is installed and a final inspection after. These two waits sit inside every customer's onboarding, between signing up and a working battery.</p>
  </section>

  <section aria-labelledby="h-vol">
    <h2 id="h-vol">Permits issued each week</h2>
    <div class="chart pc-chart">%(weeks)s</div>
    <p class="src">Weeks start on Monday. The last week may be incomplete.</p>
  </section>

  <section aria-labelledby="h-s1">
    <h2 id="h-s1">Step 1: from application to permit</h2>
    <p class="intro">Days between the application date and the issue date on the city's record. Half of Base's permits were issued within %(s1m)s days and nine in ten within %(s1p)s.</p>
    <div class="chart pc-chart">%(hist)s</div>
    <p class="src">Number of permits by days waited. The last bar is 40 days or more.</p>
    %(months)s
    <p class="call">%(s1call)s</p>
  </section>

  <section aria-labelledby="h-s2">
    <h2 id="h-s2">Step 2: from permit to final inspection</h2>
    <p class="intro">This wait covers the install and the city's inspection. Of permits old enough to judge, %(w45)s were final within 45 days and %(w60)s within 60. Among the %(fin)s that have finished, the median was %(s2m)s days.</p>
    <div class="kpis pc-kpis">%(ages)s</div>
    <p class="call">%(opencall)s</p>
    <p class="src">A permit counts as open when the city lists it as Active: issued, with no final inspection recorded. Each share counts only permits issued at least that many days ago, so a new permit is never scored as late.</p>
  </section>

  <section aria-labelledby="h-zip">
    <h2 id="h-zip">By ZIP code</h2>
    <p class="intro">ZIP codes with at least %(minzip)d Base permits.</p>
    %(zips)s
  </section>

  <section aria-labelledby="h-peer">
    <h2 id="h-peer">Base and other installers at the same permit office</h2>
    %(peers)s
    <p class="src">Other installers: residential permits in the same work class whose description mentions a battery, issued in 2026. Many are solar with a battery, so the jobs are not identical. The largest are %(largest)s.</p>
  </section>

  <section aria-labelledby="h-not">
    <h2 id="h-not">What this does not show</h2>
    <ul class="pc-list">
      <li><strong>The customer's side of onboarding.</strong> The time from sign-up to the permit application, and the back-and-forth with the homeowner, are not in public records.</li>
      <li><strong>Applications still waiting.</strong> The city publishes a permit once it is issued. Applications in review are not in the data, so the true queue is longer than what is shown.</li>
      <li><strong>The utility's step.</strong> A final city inspection is not Austin Energy's permission to operate.</li>
      <li><strong>Why a permit is open.</strong> An open permit may be waiting on the install, the inspection, a correction, or a record that was never closed.</li>
      <li><strong>Other cities.</strong> This is Austin only. Dallas publishes issue dates without the other two, and I found no open permit feed for Houston or San Antonio.</li>
      <li><strong>Who is Base.</strong> Permits are matched on the contractor name "Base Power". %(early)d earlier permits under that name, issued before July 2026, are left out.</li>
    </ul>
  </section>

  <section aria-labelledby="h-next">
    <h2 id="h-next">Three things I would check with Base's own data</h2>
    <ol class="pc-list">
      <li>What separates the permits that reach final inspection in 30 days from the ones still open at 90: the crew, the inspector, the home, or a correction.</li>
      <li>How many days pass between a customer signing and the permit application, and which missing item causes most of the back-and-forth.</li>
      <li>Whether the same two clocks can be read for each city before Base enters it, from other installers' permits.</li>
    </ol>
  </section>

  <footer>
    <p>Every figure is computed from the city's open data by <code>scripts/permit-clock.py</code> in the <a class="cds--link" href="https://github.com/adamtpang/megawatt.fun">public repo</a>. No street address or permit number is published here.</p>
    <details open><summary>Source</summary><ol><li><a href="%(url)s">%(title)s</a>. %(filter)s. Read %(built)s; latest record %(asof)s.</li></ol></details>
  </footer>
''' % {
        'say': html.escape(say), 'asof': fmt_day(d['asOf']), 'built': fmt_day(d['built']), 'url': d['source']['url'], 'title': html.escape(d['source']['title']), 'filter': html.escape(d['source']['filter']),
        'kpis': tile('Permits issued', format(b['permits'], ','), 'since July') + tile('Application to permit', num(b['step1']['median']), 'days, median') + tile('Final within 60 days', share(w60), 'of %s old enough' % format(w60['eligible'], ',')) + tile('Open now', format(o['total'], ','), 'median age %s days' % num(o['medianAge'])),
        'weeks': bars(d['weeks'], lambda x: x['issued'], lambda x: '%d %s' % (int(x['week'][8:]), dt.date.fromisoformat(x['week']).strftime('%b')), every=max(1, len(d['weeks']) // 7)),
        'hist': bars(d['step1Histogram'], lambda x: x['n'], lambda x: str(x['days']) + ('+' if x['days'] == 40 else ''), color='#009d9a', every=5),
        's1m': num(b['step1']['median']), 's1p': num(b['step1']['p90']), 's2m': num(b['step2Finished']['median']), 'fin': format(b['step2Finished']['n'], ','), 'w45': share(w45), 'w60': share(w60),
        'months': table(['Month issued', 'Permits', 'Median wait', 'Nine in ten within', 'Final in 45 days', 'Final in 60 days'], month_rows),
        's1call': html.escape('The wait has held steady while volume grew: the median was %d days in %s (%s permits) and %d days in %s (%s permits). The slowest month was %s at %d days.' % (
            d['months'][0]['step1Median'], mname(d['months'][0]['month']), format(d['months'][0]['issued'], ','), d['months'][-1]['step1Median'], mname(d['months'][-1]['month']), format(d['months'][-1]['issued'], ','), mname(slow['month']), slow['step1Median'])),
        'ages': ''.join(tile(x['label'], format(x['n'], ','), 'open') for x in o['buckets']),
        'opencall': html.escape('%s permits are open. %d of them were issued more than 90 days ago and have no final inspection on record. Those are the ones worth a look first.' % (format(o['total'], ','), over90)),
        'minzip': MIN_ZIP, 'zips': table(['ZIP', 'Permits', 'Median wait for permit', 'Final in 45 days', 'Open now'], zip_rows),
        'peers': table(['Installer', 'Permits', 'Median wait for permit', 'Nine in ten within', 'Final in 60 days'], peer_rows),
        'largest': html.escape(', '.join('%s (%d)' % (x['name'], x['permits']) for x in p['largest']) or 'none in this period'), 'early': d['baseEarlier'],
    }
    return shell.replace('<!--permit-clock-->', body)


SHELL = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Base Power's Austin permit clock · megawatt.fun</title>
<link rel="canonical" href="https://megawatt.fun/permits">
<meta name="description" content="How long the City of Austin takes to permit and inspect Base Power's home batteries, from the city's public permit records. Independent. Not affiliated with Base Power.">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/favicon.ico">
<link rel="stylesheet" href="/vendor/carbon/styles.min.css"><link rel="stylesheet" href="/shell.css"><link rel="stylesheet" href="/day.css"><link rel="stylesheet" href="/permits.css">
<script src="/nav.js" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to the page</a>
%(header)s
<main id="main" class="wrap">
<!-- Generated by scripts/permit-clock.py from the City of Austin's open permit data. Do not edit by hand. --><!--permit-clock-->
</main>
%(footer)s
</body>
</html>
'''


def main():
    raw = json.loads(CACHE.read_text(encoding='utf-8')) if '--cached' in sys.argv else fetch()
    d = build(raw)
    (ROOT / 'data' / 'permit-clock.json').write_text(json.dumps(d, indent=1) + '\n', encoding='utf-8', newline='\n')
    home = (ROOT / 'index.html').read_text(encoding='utf-8')
    block = lambda n: re.search(r'<!--%s-->[\s\S]*?<!--/%s-->' % (n, n), home).group(0)
    page = render(d, SHELL % {'header': block('mw-header'), 'footer': block('mw-footer')})
    (ROOT / 'permits.html').write_text(page, encoding='utf-8', newline='\n')
    b = d['base']
    print('as of', d['asOf'], '| Base permits', b['permits'], '| step 1 median', b['step1']['median'], 'p90', b['step1']['p90'], '| final within 60:', b['within']['60'], '| open', d['open'])


if __name__ == '__main__':
    main()
