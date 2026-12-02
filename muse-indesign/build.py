#!/usr/bin/env python3
"""Builds the InDesign extension (the Muse/ folder you install) from the shared prototype sources in ../muse plus src/.
   Run:  python3 build.py        (no other tools needed)"""
import os, re, shutil, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(HERE, '..', 'muse')
SRC = os.path.join(HERE, 'src')
OUT = os.path.join(HERE, 'Muse')

def read(p): return open(p, encoding='utf-8').read()
def write(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write(s)
def copy(src, dst):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copyfile(src, dst)

if os.path.isdir(OUT): shutil.rmtree(OUT)
copy(os.path.join(SRC, 'manifest.xml'), os.path.join(OUT, 'CSXS', 'manifest.xml'))
copy(os.path.join(SRC, 'host.jsx'), os.path.join(OUT, 'jsx', 'host.jsx'))
for f in ('muse.css', 'engine.js', 'photos.js', 'topics-sport.js', 'themes.js', 'details.js', 'objects-drawn.js', 'app.js'): copy(os.path.join(WEB, f), os.path.join(OUT, f))
for f in ('plugin.css', 'guard.js', 'bridge.js', 'plugin.js'): copy(os.path.join(SRC, f), os.path.join(OUT, f))
STAMP = time.strftime('%Y-%m-%d %H:%M')   # shown in Me > InDesign connection, so we can tell which build is installed
pj = os.path.join(OUT, 'plugin.js'); write(pj, read(pj).replace('__BUILD__', STAMP))

# index.html: the prototype's own markup (so app.js finds every element it expects), plus the plugin's files and bar
html = read(os.path.join(WEB, 'index.html'))
def swap(old, new):
    global html
    assert html.count(old) == 1, 'index.html anchor not found: ' + old
    html = html.replace(old, new)
swap('<link rel="stylesheet" href="muse.css">', '<link rel="stylesheet" href="muse.css">\n<link rel="stylesheet" href="plugin.css">')
swap('<div id="ctx">', '<div id="pbar"></div>\n      <div id="pbanner" hidden></div>\n      <div id="ctx">')
swap('<script src="engine.js"></script>', '<script src="guard.js"></script>\n<script>window.MUSE_PLUGIN=true;</script>\n<script src="engine.js"></script>')
swap('<script src="app.js"></script>', '<script src="app.js"></script>\n<script src="bridge.js"></script>\n<script src="plugin.js"></script>')
write(os.path.join(OUT, 'index.html'), html)

# the browser test page: same files, plus a stand-in for InDesign (test/mock.js) loaded first
t = html.replace('<head>', '<head>\n<base href="../Muse/">', 1).replace('<script>window.MUSE_PLUGIN=true;</script>', '<script>window.MUSE_PLUGIN=true;</script>\n<script src="../test/fast_timers.js"></script>\n<script src="../test/mock.js"></script>', 1)
write(os.path.join(HERE, 'test', 'index.html'), t)

# checks: ExtendScript is ES3, so the host file must not use newer syntax
jsx = read(os.path.join(SRC, 'host.jsx'))
code = re.sub(r'/\*.*?\*/', '', jsx, flags=re.S)
code = re.sub(r'(^|[^:\\])//[^\n]*', r'\1', code)
bad = []
for pat, why in [(r'\blet\b', 'let'), (r'\bconst\b', 'const'), (r'=>', 'arrow function'), (r'\.forEach\(', 'forEach'), (r'\.map\(', 'map'),
                 (r'\.filter\(', 'filter'), (r'JSON\.', 'JSON'), (r'`', 'template literal'), (r'Object\.keys', 'Object.keys'), (r',\s*[}\]]', 'trailing comma')]:
    if re.search(pat, code): bad.append(why)
if any(ord(c) > 127 for c in jsx): bad.append('non-ASCII characters (use \\u escapes)')
if bad: sys.exit('host.jsx uses syntax ExtendScript may not accept: ' + ', '.join(bad))
for f in ('engine.js', 'photos.js', 'topics-sport.js', 'themes.js', 'details.js', 'objects-drawn.js', 'app.js', 'guard.js', 'bridge.js', 'plugin.js'):
    assert '</script' not in read(os.path.join(OUT, f)).lower(), f

# InDesign 2019-2024 panels run Chromium 74 (CEP 10) to 88 (CEP 11). Keep to what Chromium 88 can run; fail loudly if shared code drifts past it.
late_js = [(r'\.at\(', 'Array/String.at (Chromium 92)'), (r'structuredClone', 'structuredClone (98)'), (r'Object\.hasOwn\b', 'Object.hasOwn (93)'),
           (r'\?\?=|\|\|=|&&=', 'logical assignment (85+, avoid)'), (r'\.findLast', 'findLast (97)'), (r'\.(toSorted|toReversed|toSpliced)\(', 'toSorted etc (110)'),
           (r'roundRect', 'canvas roundRect (99)'), (r'Object\.groupBy|Promise\.withResolvers|Array\.fromAsync', 'newer built-ins'), (r'replaceChildren', 'replaceChildren (86)')]
late_css = [(r':has\(', ':has (105)'), (r'color-mix', 'color-mix (111)'), (r'[0-9]\s*(dvh|svh|lvh)\b', 'dvh/svh (108)'), (r'@container|@layer|@scope', 'container/layer/scope queries (99+)'),
            (r'text-wrap', 'text-wrap (114)'), (r'scrollbar-gutter', 'scrollbar-gutter (94)'), (r'oklch|oklab|light-dark\(', 'newer colour functions (111+)'), (r'content-visibility', 'content-visibility (85, avoid)')]
late = []
for f, rules in [(f, late_js) for f in ('engine.js', 'topics-sport.js', 'themes.js', 'details.js', 'objects-drawn.js', 'app.js', 'guard.js', 'bridge.js', 'plugin.js')] + [(f, late_css) for f in ('muse.css', 'plugin.css')]:
    src = read(os.path.join(OUT, f))
    for pat, why in rules:
        if re.search(pat, src): late.append(f + ': ' + why)
if late: sys.exit('Uses browser features newer than the InDesign panel engine (Chromium 88): ' + '; '.join(late))

hv = re.search(r"M\.version = '([^']+)'", jsx).group(1)
pv = re.search(r"hostVersion:'([^']+)'", read(os.path.join(OUT, 'plugin.js'))).group(1)
assert hv == pv, 'host.jsx is version %s but plugin.js expects %s' % (hv, pv)

size = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(OUT) for f in fs)
print('Built', OUT, '(%.1f MB)' % (size / 1e6))
for d, _, fs in sorted(os.walk(OUT)):
    for f in sorted(fs): print('  ', os.path.relpath(os.path.join(d, f), OUT))
