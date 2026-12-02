#!/usr/bin/env python3
"""Convert an author-approved essay bundle (standalone HTML) into a site post (spec docs/spec/F1b-essay-import.md).

Usage: python3 -I scripts/import-essay.py <bundle_dir> <slug> scripts/essays/<slug>.json <repo_root>
(the JSON holds the author's frontmatter decisions and optional "webp_lossless": [file names])

Text is copied verbatim. Only structural changes are made:
- <script>/<style>/<head> dropped; site renders <h1> from the title, so the essay <h1> and kicker are dropped;
- the subtitle (.dek / .sub / first <p><em>) is kept as <p class="e-dek">;
- every class name gets an "e-" prefix (avoids collisions with site classes such as .hero, .kicker);
- SVG ids are made unique per figure (the source repeats id="warm" etc. in several SVGs);
- embedded data: images are written to public/img/<slug>/ and referenced by path, with width/height and lazy loading;
- newlines inside <pre> become &#10; and blank lines are removed, so Markdown sees a single raw HTML block.
"""
import base64, hashlib, io, json, os, re, sys

from PIL import Image  # only used to read image dimensions

bundle, slug, fm_path, root = sys.argv[1:5]
src = open(os.path.join(bundle, f'{slug}.html'), encoding='utf-8').read()
fm = json.load(open(fm_path, encoding='utf-8'))

# Author-requested wording changes (exact, each must match once in the source). The text fixture below is
# regenerated from the same edited source, so F1b-2 keeps proving identity with the author's final text.
for old, new in fm.get('author_edits', []):
    assert src.count(old) == 1, f'author_edit must match exactly once: {old!r}'
    src = src.replace(old, new)

def fixture_text(html_src):
    import html as _html
    b = re.search(r'<body[^>]*>(.*)</body>', html_src, re.S).group(1)
    b = re.sub(r'<(script|style)\b.*?</\1>', '', b, flags=re.S)
    b = re.sub(r'<p class="kicker">.*?</p>', '', b, count=1, flags=re.S)
    b = re.sub(r'<h1\b[^>]*>.*?</h1>', '', b, count=1, flags=re.S)
    t = _html.unescape(re.sub(r'<[^>]+>', ' ', b))
    return re.sub(r'\s+', ' ', t).strip() + '\n'
os.makedirs(os.path.join(root, 'tests', 'fixtures', 'essays'), exist_ok=True)
open(os.path.join(root, 'tests', 'fixtures', 'essays', f'{slug}.txt'), 'w', encoding='utf-8').write(fixture_text(src))

body = re.search(r'<body[^>]*>(.*)</body>', src, re.S).group(1)
body = re.sub(r'<(script|style)\b.*?</\1>', '', body, flags=re.S)
assert '<script' not in body.lower()

# Subtitle: keep it in place as <p class="dek">; drop h1 and kicker (site chrome renders title and date).
dek = None
m = re.search(r'<p class="(?:dek|sub)">(.*?)</p>', body, re.S)
if m:
    dek = m.group(1)
else:
    m = re.search(r'(?<=</h1>)\s*<p><em>(.*?)</em></p>', body, re.S)
    if m:
        dek = m.group(1); body = body.replace(m.group(0), f'<p class="dek">{dek}</p>', 1)
body = re.sub(r'<p class="kicker">.*?</p>', '', body, count=1, flags=re.S)
body = re.sub(r'<h1\b[^>]*>.*?</h1>', '', body, count=1, flags=re.S)

# Unwrap page-level containers; keep their content (Terzo's <footer> becomes a closing paragraph).
body = re.sub(r'</?(main|header)\b[^>]*>', '', body)
body = re.sub(r'<footer\b[^>]*>(.*?)</footer>', r'<p class="colophon">\1</p>', body, flags=re.S)

# Unique SVG ids per figure.
def fix_svg(match, counter=[0]):
    counter[0] += 1
    svg, n = match.group(0), counter[0]
    for i in set(re.findall(r'\bid=["\']([^"\']+)["\']', svg)):
        svg = re.sub(rf'\bid=["\']{re.escape(i)}["\']', f'id="{slug}-f{n}-{i}"', svg)
        svg = svg.replace(f'url(#{i})', f'url(#{slug}-f{n}-{i})').replace(f'href="#{i}"', f'href="#{slug}-f{n}-{i}"')
    return svg
body = re.sub(r'<svg\b.*?</svg>', fix_svg, body, flags=re.S)

# Prefix every class name.
body = re.sub(r'class=(["\'])(.*?)\1', lambda m: 'class="' + ' '.join('e-' + c for c in m.group(2).split()) + '"', body)

# Embedded images -> files. Name by matching bundle img/ files, else by order.
img_dir = os.path.join(bundle, 'img')
by_hash = {}
if os.path.isdir(img_dir):
    for f in os.listdir(img_dir):
        by_hash[hashlib.sha256(open(os.path.join(img_dir, f), 'rb').read()).hexdigest()] = f
out_dir = os.path.join(root, 'public', 'img', slug)
os.makedirs(out_dir, exist_ok=True)
count = [0]
def fix_img(m):
    count[0] += 1
    tag, ext, data = m.group(0), m.group(1), m.group(2)
    raw = base64.b64decode(data)
    name = by_hash.get(hashlib.sha256(raw).hexdigest()) or f'{count[0]:02d}-embedded.{"jpg" if ext == "jpeg" else ext}'
    im = Image.open(io.BytesIO(raw)); w, h = im.size
    if name in fm.get('webp_lossless', []):
        # Author decision 2026-12-01: lossless WebP (pixel-identical, much smaller), not a regeneration.
        name = os.path.splitext(name)[0] + '.webp'
        im.save(os.path.join(out_dir, name), 'WEBP', lossless=True, method=6)
    else:
        open(os.path.join(out_dir, name), 'wb').write(raw)
    loading = 'eager' if count[0] == 1 else 'lazy'
    tag = tag.replace(m.group(0)[m.group(0).index('src="'):m.group(0).index('"', m.group(0).index('src="') + 5) + 1],
                      f'src="/img/{slug}/{name}" width="{w}" height="{h}" loading="{loading}" decoding="async"')
    return tag
body = re.sub(r'<img\b[^>]*?src="data:image/(\w+);base64,([^"]+)"[^>]*>', fix_img, body)
assert 'data:image' not in body

# Single raw HTML block for Markdown.
body = re.sub(r'<pre\b.*?</pre>', lambda m: m.group(0).replace('\n', '&#10;'), body, flags=re.S)
lines = [l.rstrip() for l in body.split('\n')]
body = '\n'.join(l for l in lines if l.strip())

def yaml_str(s): return json.dumps(s, ensure_ascii=False)
front = ['---',
         f'title: {yaml_str(fm["title"])}',
         f'description: {yaml_str(fm["description"])}',
         f'publishedAt: {fm["publishedAt"]}',
         *([f'updatedAt: {fm["updatedAt"]}'] if fm.get('updatedAt') else []),
         f'draft: {"true" if fm["draft"] else "false"}',
         f'level: {fm["level"]}',
         'tags: [' + ', '.join(yaml_str(t) for t in fm['tags']) + ']',
         '---', '']
md = '\n'.join(front) + f'<div class="essay essay-{slug}">\n{body}\n</div>\n'
open(os.path.join(root, 'src', 'content', 'posts', f'{slug}.md'), 'w', encoding='utf-8').write(md)
print(f'{slug}: {len(md)} bytes, {count[0]} images, dek={"yes" if dek else "no"}')
