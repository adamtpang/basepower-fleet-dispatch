"""megawatt.fun is a Base Power gift: five tools at five addresses. Run from the repo root: python scripts/apply-gifts.py

What it does, safe to run again:
- Copies the header and footer from index.html (the master) onto every page.
- Points old links at the new addresses (/market -> /markets, /pitch -> /utilities, /supply -> /supplychain,
  /finance -> /financing).
- Marks every page outside the gift as noindex. Shelved pages stay public at their address, unlisted.
"""
import glob, re

MOVED = {'/market': '/markets', '/pitch': '/utilities', '/supply': '/supplychain', '/finance': '/financing', '/notes/expansion-map': '/markets'}
# Since 2026-12-01 the site is the field line (a React page in web/). These older pages stay listed because the
# "Other tools" page and the footer link to them.
GIFT = {'index.html', 'markets.html', 'utilities.html', 'supplychain.html', 'financing.html', 'permits.html',
        'about.html', 'contact.html', 'privacy.html', 'sources.html'}
NOINDEX = '<meta name="robots" content="noindex">'

home = open('index.html', encoding='utf-8').read()
block = lambda s, n: re.search(r'<!--%s-->[\s\S]*?<!--/%s-->' % (n, n), s)
HEADER, FOOTER = block(home, 'mw-header').group(0), block(home, 'mw-footer').group(0)

pages = sorted(glob.glob('*.html') + glob.glob('notes/*.html') + glob.glob('shelved/*.html') + ['scripts/plug-and-play.template.html'])
for path in pages:
    name = path.replace(chr(92), '/')
    s = open(path, encoding='utf-8', newline='').read()
    before = s
    for tag, new in (('mw-header', HEADER), ('mw-footer', FOOTER)):
        m = block(s, tag)
        if m: s = s.replace(m.group(0), new)
    for old, new in MOVED.items():
        s = re.sub(r'(href="(?:https://megawatt\.fun)?)%s(?=["#?])' % re.escape(old), r'\g<1>' + new, s)
    for old, new in MOVED.items():  # canonical and og:url of the renamed pages
        s = s.replace('"https://megawatt.fun%s"' % old, '"https://megawatt.fun%s"' % new)
    if name not in GIFT and NOINDEX not in s and '<head>' in s:
        s = s.replace('<meta charset="utf-8">', '<meta charset="utf-8">' + NOINDEX, 1) if '<meta charset="utf-8">' in s else s.replace('<head>', '<head>\n' + NOINDEX, 1)
    if s != before:
        open(path, 'w', encoding='utf-8', newline='').write(s)
        print('updated', name)
