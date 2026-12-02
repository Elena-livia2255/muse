#!/usr/bin/env python3
"""Builds Muse Boards for Chrome and Edge: the folder to "Load unpacked" (Muse-extension/) and the zip for testers
   (dist/Muse-for-Chrome-and-Edge.zip), from the shared Muse files in ../muse plus src/.
   Run:  python3 build.py        (standard library only)"""
import getpass, json, os, re, shutil, sys, time, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(HERE, '..', 'muse')
SRC = os.path.join(HERE, 'src')
OUT = os.path.join(HERE, 'Muse-extension')
DIST = os.path.join(HERE, 'dist')
ZIP = os.path.join(DIST, 'Muse-Boards-for-Chrome-and-Edge.zip')

def read(p): return open(p, encoding='utf-8').read()
def write(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write(s)
def copy(a, b):
    os.makedirs(os.path.dirname(b), exist_ok=True)
    shutil.copyfile(a, b)

# the shared files: whatever ../muse/index.html loads, in that order (so new shared scripts are picked up by themselves)
html = read(os.path.join(WEB, 'index.html'))
scripts = re.findall(r'<script src="([^"]+)"></script>', html)
styles = re.findall(r'<link rel="stylesheet" href="([^"]+)">', html)
if re.search(r'<script(?![^>]*\bsrc=)[^>]*>', html): sys.exit('../muse/index.html has an inline <script>: Manifest V3 does not allow those in an extension page')
if not scripts or not styles: sys.exit('could not find the shared scripts and stylesheets in ../muse/index.html')

if os.path.isdir(OUT): shutil.rmtree(OUT)
for f in scripts + styles: copy(os.path.join(WEB, f), os.path.join(OUT, f))
for f in ('manifest.json', 'sw.js', 'ext-pre.js', 'ext.js', 'ext.css'): copy(os.path.join(SRC, f), os.path.join(OUT, f))
for f in sorted(os.listdir(os.path.join(SRC, 'icons'))):
    if f.endswith('.png'): copy(os.path.join(SRC, 'icons', f), os.path.join(OUT, 'icons', f))
STAMP = time.strftime('%Y-%m-%d %H:%M')
write(os.path.join(OUT, 'ext.js'), read(os.path.join(OUT, 'ext.js')).replace('__BUILD__', STAMP))

# the panel page: Muse's own page, plus ext.css, ext-pre.js first and ext.js last
page = html.replace('<title>Muse Mood Board</title>', '<title>Muse</title>')
last_css = '<link rel="stylesheet" href="%s">' % styles[-1]
page = page.replace(last_css, last_css + '\n<link rel="stylesheet" href="ext.css">', 1)
first_js = '<script src="%s"></script>' % scripts[0]
page = page.replace(first_js, '<script src="ext-pre.js"></script>\n' + first_js, 1)
last_js = '<script src="%s"></script>' % scripts[-1]
page = page.replace(last_js, last_js + '\n<script src="ext.js"></script>', 1)
write(os.path.join(OUT, 'sidepanel.html'), page)

# the test page: the same panel, with stand-ins for Chrome's APIs loaded first
t = page.replace('<head>', '<head>\n<base href="../Muse-extension/">', 1).replace('<script src="ext-pre.js"></script>', '<script src="../test/fast_timers.js"></script>\n<script src="../test/chrome_stub.js"></script>\n<script src="ext-pre.js"></script>', 1)
write(os.path.join(HERE, 'test', 'index.html'), t)

# checks
man = json.loads(read(os.path.join(OUT, 'manifest.json')))
assert man['manifest_version'] == 3, 'Manifest V3 expected'
need = [man['side_panel']['default_path'], man['background']['service_worker']] + list(man['icons'].values()) + list(man['action']['default_icon'].values())
missing = [f for f in need if not os.path.isfile(os.path.join(OUT, f))]
if missing: sys.exit('manifest names files that are not in the build: ' + ', '.join(missing))
bad = []
for root, _, fs in os.walk(OUT):
    for f in fs:
        p = os.path.join(root, f); rel = os.path.relpath(p, OUT)
        if f.endswith('.js'):
            code = read(p)
            for pat, why in [(r'\beval\s*\(', 'eval'), (r'new Function\s*\(', 'new Function'), (r'\bfetch\s*\(\s*[\'"`]https?:', 'a network fetch'), (r'XMLHttpRequest', 'XMLHttpRequest')]:
                if re.search(pat, code): bad.append(rel + ': ' + why)
        if f.endswith('.html'):
            h = read(p)
            if re.search(r'<script(?![^>]*\bsrc=)[^>]*>', h): bad.append(rel + ': inline script')
            if re.search(r'\son[a-z]+="', h): bad.append(rel + ': inline event attribute')
if bad: sys.exit('Not allowed in a Manifest V3 extension page (or not wanted: no network): ' + '; '.join(bad))

# the zip for testers
readme = read(os.path.join(SRC, 'readme.txt')).replace('{BUILD}', STAMP)
crlf = lambda s: s.replace('\r\n', '\n').replace('\n', '\r\n')
files = [('Muse Boards for Chrome and Edge/READ ME FIRST.txt', crlf(readme).encode('utf-8'))]
for root, dirs, fs in os.walk(OUT):
    dirs.sort()
    for f in sorted(fs):
        if f == '.DS_Store': continue
        p = os.path.join(root, f)
        files.append(('Muse Boards for Chrome and Edge/Muse-extension/' + os.path.relpath(p, OUT).replace(os.sep, '/'), open(p, 'rb').read()))
mine = [os.path.expanduser('~').encode(), getpass.getuser().encode()]
for arc, data in files:
    if any(m and m in data for m in mine): sys.exit("Refusing to pack: %s contains this computer's home folder or user name" % arc)
os.makedirs(DIST, exist_ok=True)
now = time.localtime()[:6]
with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED) as z:
    for arc, data in files:
        zi = zipfile.ZipInfo(arc, date_time=now); zi.create_system = 3; zi.external_attr = (0o644 << 16); zi.compress_type = zipfile.ZIP_DEFLATED
        z.writestr(zi, data)
size = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(OUT) for f in fs)
print('Built %s (%.1f MB, build %s); shared files: %s' % (OUT, size / 1e6, STAMP, ', '.join(scripts + styles)))
print('Zip %s (%.1f MB, %d files)' % (ZIP, os.path.getsize(ZIP) / 1e6, len(files)))
